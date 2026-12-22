# BUG — blocage-chargement

**Étape :** Bug fix (diagnostiquer → corriger → tester) — README de la méthode §6.
**Fichier cible :** `documentation/bugs/BUG-BLOCAGE-CHARGEMENT-2026-12-19.md`.
**Date du signalement :** 2026-12-18 — **Signalé par :** Claude, en recette du lot B (page figée environ 20 s au chargement) ; présent aussi sur le site public 0.9.0.
**Version concernée :** 0.10.0 (site public, `main` = `d1d2695`) ; même comportement en 0.9.0 et sur la préversion. Site ; `.exe` non mesuré (même code).
**Statut :** **corrigé et vérifié pour le lot C1** (22/12/2026) : les deux causes propres au lot C1 (index de recherche, C1-7 ; infobulles, C1-8) sont corrigées, testées et mesurées par Claude dans le Chrome d'Ory (§1.7 à §1.9). Le blocage de fond, commun à 0.10.0 et 0.11.0 (lectures IndexedDB, rendu de l'inventaire monté même replié), est **reporté au chantier « performance »** (TODO §0, après le lot C). Ligne A-TESTER « ressenti au démarrage » d'Ory encore ouverte. Correctif décidé par Ory le 19/12/2026 (§1.4) : piste A dans **C1**, B après mesure, C en chantier « performance ».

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

### 1.3 Cause — diagnostic initial du 19/12, supersédé par §1.5

> **Attention :** les mesures du 21/12 consignées en §1.5 invalident l'hypothèse initiale ci-dessous. L'ouverture SQLite est courte ; le blocage principal vient de la relecture des index de recherche. Ce paragraphe est conservé pour tracer l'historique du diagnostic, pas comme cause retenue pour C1-7.

- **Cause initialement retenue (très probable au 19/12, invalidée le 21/12) :** à chaque chargement, l'appli **rouvre en mémoire les deux bases SQLite complètes** (347 + 343 Mo) avec `new SQL.Database(new Uint8Array(cacheBrut))` (`src/lib/manifest/download.ts`, ≈ l. 325, branche « Données du jeu à jour »). Cette ouverture est **synchrone** : le moteur SQLite (WebAssembly) agrandit sa mémoire et y recopie tout le fichier, et la page ne peut rien faire pendant ce temps. Elle est appelée pour le français puis pour l'anglais par `chargerLangues` (`src/components/RechercheManifest.tsx`, ≈ l. 215–270), avec, entre les deux, la relecture des index de recherche (`indexerManifest`, `src/lib/manifest/search.ts`) et de l'index des perks (`construireIndexInversePerks`, `src/lib/manifest/perkSource.ts`).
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

### 1.5 Mesures du 21/12/2026 — cause réelle et taille des index (Claude, Chrome d'Ory, données réelles)

Les mesures suivantes sont fournies par Claude sur le Manifest réel `245114.26.10.13.2000-1-bnet.66137` ; elles ne sont pas présentées comme des mesures locales de Vibe. Elles supersèdent le diagnostic initial §1.3.

- Le relevé `DUREES_DERNIER_CHARGEMENT` montre une réouverture SQLite courte : **ouverture (FR) 0,4 à 1,3 s**, **ouverture (EN) 0,3 s**. Le gros du blocage vient de **indexation (FR) jusqu'à 8,4 s** et **indexation (EN) 8 à 10 s**, c'est-à-dire de la relecture des index `search_v3_…` depuis IndexedDB ; les blocs longs sont attribués à `IDBRequest.onsuccess`.
- C1-5 n'a fait gagner qu'environ **3 s de blocage cumulé** : **17,6/18,3 s avant**, **15,6/14,8 s après** ; la première recherche paie encore environ **10 s**.
- Cause prouvée : `LigneIndexee.jsonNormalise` est construit par `normaliserRecherche(json)` dans `obtenirIndexTable` / `obtenirIndexTableParTranches`, donc chaque index persiste une copie normalisée de la fiche JSON complète.

| Index | Lignes | `jsonNormalise` actuel | Textes seuls | Relecture (`structuredClone` ≈ IndexedDB), actuel → textes |
|---|---:|---:|---:|---:|
| InventoryItem FR | 38 894 | 200,3 M caractères | 11,8 M | 0,97 s → 0,07 s |
| InventoryItem EN | 38 894 | 198,6 M | 10,1 M | 1,11 s → 0,10 s |
| Record FR / EN | 6 168 | 8,4 / 8,3 M | 0,7 / 0,5 M | 0,07 / 0,02 s → 0,01 s |
| SandboxPerk FR / EN | 5 203 | 2,5 / 2,4 M | 0,5 / 0,4 M | 0,04 / 0,01 s → 0,00 s |
| **Total** | | **420 M** | **24 M (÷ 17)** | **2,2 s → 0,2 s** (page au calme ; plusieurs fois plus au démarrage) |

« Textes seuls » = toutes les valeurs de type chaîne de la définition, sauf celles qui commencent par `/common` (chemins d'icônes) ou `http` (adresses), jointes par `\n`, puis normalisées. Les nombres, booléens, `null` et noms de clés sont exclus ; `flavorText` est conservé.

Comparaison réelle fournie par Claude sur **30 recherches** : **28/30 identiques au nombre près** ; `perk` passe de **38 887 à 1 255** lignes et `icon` de **50 265 à 21 EN / 36 FR**, ce qui est du bruit retiré (clés et chemins), **aucune ligne gagnée**. Les recherches de référence sont : `dévoration`, `fusil automatique`, `solaire`, `rapidité de tir`, `surcharge d'arme`, `orbe de puissance`, `grenade`, `chasseur`, `exotique`, `cryo-électrique`, `incandescence`, `la gouvernante`, `rétroneuf`, `catalyseur`, `raid`, `one-two`, `cœur`, `l'aube` ; en anglais `devour`, `auto rifle`, `incandescent`, `weapon surge`, `orb of power`, `rampage`, `kill clip`, `hunter`, `exotic`. Cette comparaison n'a pas été refaite par Vibe sur les données réelles.

### 1.7 Mesure après C1-7 (22/12/2026, Claude, Chrome d'Ory)

Après la fusion de C1-7, l'indexation passe à **0,3 s en français** et **0,2 à 0,6 s en anglais**, au lieu de **2 à 3 s** et **7 s** précédemment. La recherche bilingue est prête **8 s plus tôt**. Ces mesures sont fournies par Claude sur le Chrome d'Ory, pas refaites localement par Vibe.

### 1.8 Régression de performance des infobulles (22/12/2026, Claude, Chrome d'Ory, lecture seule)

| Page chargée | Public 0.10.0 | Préversion 0.11.0 |
|---|---|---|
| Éléments dans la page | 29 955 | **41 236 (+38 %)** |
| `[data-infobulle-declencheur]` | 0 | **4 872**, dont **4 821 dans `#bloc-corps-inventaire`** |
| `[data-infobulle-i]` (bouton tactile) | 0 | **4 872, tous en `display: none`** sur PC |
| Rendu React au démarrage, après l'inventaire | 2,0 à 2,2 s | **2,9 à 5,2 s** |
| « Actualiser » l'inventaire (mise à jour sans montage) | 1,2 à 2,3 s | 1,1 à 2,7 s |

Cause probable : chaque perk monte une `InfobullePerk` complète, même fermée, avec une enveloppe, un bouton « i » caché sur PC et environ 20 crochets React. Le lien de cause devra être prouvé par le test rouge puis par la mesure après correctif C1-8 sur le même code de test.

### 1.9 Mesure après C1-8 (Claude, 22/12/2026 vers 9 h 30, Chrome d'Ory, connecté, en alternance)

Préversion `draft-ergonomie` à `1c7b696` (PR #130 fusionnée), public 0.10.0. Le premier chargement de chaque site est mis à part : préversion, indexation EN 7,9 s (index reconstruit une fois) ; public, reconnexion Bungie puis indexation FR 11,2 s et un bloc de 8,7 s.

| Rechargement connecté | Éléments dans la page | « i » sur PC | Rendu après l'inventaire | Blocage cumulé (32 s) | Recherche bilingue prête |
|---|---|---|---|---|---|
| Public 0.10.0, n° 1 | 29 976 | 0 | 3,4 s | 12,7 s | 10,9 s |
| Public 0.10.0, n° 2 | 29 976 | 0 | 3,4 s | 14,5 s | 13,6 s |
| Préversion C1-8, n° 1 | 31 513 | 0 | 2,6 s (+ 1,5 s) | 11,7 s | 7,8 s |
| Préversion C1-8, n° 2 | 31 513 | 0 | 2,2 s (+ 0,5 s) | 12,1 s | 9,1 s |
| Préversion C1-8, n° 3 | 31 513 | 0 | 2,9 s (+ 2,3 s) | 14,2 s | 17,5 s |

- **C1-8 vérifié** : 31 513 éléments au lieu de 41 236 (+5 % par rapport au public, au lieu de +38 %), aucun « i » sur PC, 4 872 déclencheurs toujours présents. Le rendu après l'inventaire revient au niveau du public mesuré dans la même séance (2,2 à 2,9 s contre 3,4 s).
- **À surveiller** : dans 2 essais sur 3, la préversion a un second bloc de rendu (0,5 à 2,3 s) quelques secondes après le premier ; le public n'en a qu'un. Ce bloc suit probablement une seconde réponse de l'inventaire ou l'arrivée de l'anglais. Pas de diagnostic à ce stade.
- **Ce qui reste, commun à 0.10.0 et 0.11.0** : 3 à 5 lectures IndexedDB de 0,8 à 2,2 s et le rendu de l'inventaire (2 à 3,5 s). Le blocage cumulé reste de 12 à 14 s des deux côtés : c'est le chantier performance, après le lot C.
- Bilan du bug pour C1 : les deux causes propres au lot C1 (index de recherche C1-7, infobulles C1-8) sont corrigées et vérifiées. Statut : **corrigé pour C1** ; le blocage de fond est reporté au chantier performance.

## 2. Corriger

### 2 ter Correctif C1-8 — infobulle unique (22/12/2026)

**Cause prouvée sur le faux inventaire de test (§1.8)** : chaque déclencheur montait une `InfobullePerk` complète avec ses crochets React, une enveloppe et un bouton « i » même sur PC. Sur la base `8842359`, sans correctif, les nouveaux contrôles sont rouges : logique **14/15** (`/tmp/c1-8-rouge-8842359-logique.log`) et UI **7/10** (`/tmp/c1-8-rouge-8842359-poids.log`). La page de poids compte **12 703 éléments**, dont **2 100 enveloppes** et **2 100 boutons « i »** ; cinq montages donnent **158,50, 142,70, 321,60, 207,90, 189,40 ms**, médiane **189,40 ms**.

**Correctif limité à la cause** : un gestionnaire au niveau du module conserve l'unique état actif, les minuteurs, le mode et le déclencheur ; `InfobulleGlobale`, monté une fois dans `App`, rend le portail et ne monte `ContenuPerk` que pendant l'ouverture. `InfobullePerk` est une fonction sans crochet qui clone l'enfant et compose les anciens gestionnaires. Sur PC, l'enfant est rendu seul ; sur tactile, l'enveloppe et le « i » sont conservés, avec un seul attribut `data-infobulle-declencheur` par déclencheur. Échap, toucher ailleurs, position et `aria-describedby` sont conservés ; les écouteurs et le `MutationObserver` ne sont actifs que pendant l'ouverture. Les **13 appelants de production sont inchangés**. Les règles `@media (hover: hover)` de `index.css` reproducent le calcul flex des grilles après suppression de l'enveloppe.

- [x] Vert local sur le même faux inventaire : logique **15/15**, poids UI **10/10**, **8 503 éléments**, **0 enveloppe** et **0 « i »** sur PC ; tactile **2 100 déclencheurs/enveloppes/« i »** et ouverture verte. Médiane finale de cinq montages **135,30 ms** (`/tmp/c1-8-final-infobulle-poids.log`), soit **−4 200 éléments (−33,1 %)** et **−54,10 ms (−28,6 %)** par rapport au rouge. Mesures locales sans seuil bloquant, non substituables à Chrome d'Ory.
- [x] Comportement et non-régression ciblée : `infobulle-perk.py` **109/109** (Doctrine, Artefact et « fenêtre fermée → bulle libérée » inclus), `infobulle-build-analyzer.py` **38/38**, `forge.py` **63/63**.
- [x] Captures PC des sept endroits fermés/ouverts : **14/14 pixel-identiques**, confirmées sur deux passes à viewport 1 400 × 1 600 et `deviceScaleFactor=2` (`/tmp/c1-8-captures-scale2.log`, `/tmp/c1-8-captures-scale2-confirmation.log`). Les essais à échelle 1 présentaient des résidus de rasterisation de ±1 par canal sur des bords fractionnaires, y compris entre témoins identiques ; ils ne sont pas revendiqués comme validés. Images archivées sur **`vibe/c1-8-captures`**, commit **`83bd8f05d1639ed4202f96d2709b8ced67099abd`**, sous `forge-armory/documentation/specs/apercus/c1-8/` : [avant](https://github.com/Orynick/Forge-Armory/tree/83bd8f05d1639ed4202f96d2709b8ced67099abd/forge-armory/documentation/specs/apercus/c1-8/avant) et [après](https://github.com/Orynick/Forge-Armory/tree/83bd8f05d1639ed4202f96d2709b8ced67099abd/forge-armory/documentation/specs/apercus/c1-8/apres) ; retirées de l'arbre de la branche de code par `git rm -r`, sans réécriture d'historique.
- [x] Vérifications locales : `npx tsc -b` **0 erreur**, `npm run test:logique` **91/91 suites, 1838/1838 contrôles**, `npm run build` **OK** ; porte UI en mode CI **49/49 séries, 1263/1263 contrôles** (quatre lots dans le sandbox), parcours **5/5 séries, 43/43 contrôles**. Journaux `/tmp/c1-8-porte-final-lot-*.log` et `/tmp/c1-8-parcours-final.log`.
- [x] Batterie CI verte sur le head de code `7c1e429`, sur push et `pull_request` (runs `50955031827` / `50955074044`, journaux lus) : logique **91/91 suites, 1838/1838 contrôles** ; `infobulle-perk` **109/109**, `infobulle-poids` **10/10**, Build Analyzer **38/38**, porte **49/49 séries, 1263/1263 contrôles**, parcours **5/5 séries, 43/43 contrôles**. Tout head documentaire ultérieur est revérifié séparément dans la PR.
- [x] PR draft **#130** vers `draft-ergonomie` sur `draft-ergo-c1-8-infobulle-unique`.
- [x] Correctif du tour Converge n° 1 sur `b33050b` : `requeteTactile` est créée une seule fois, au premier appel, puis `.matches` est lu. Nouveau contrôle rouge **10/11** avec **2 100 appels** (`/tmp/c1-8-relecture-rouge-matchmedia.log`), puis vert **11/11** avec **1 appel** (`/tmp/c1-8-relecture-vert-matchmedia.log`) ; `npx tsc -b` **0 erreur**, logique **91/91 suites, 1838/1838 contrôles**, build **OK**, `infobulle-perk` **109/109**, Build Analyzer **38/38**.
- [x] CI GitHub verte sur le head de correction `68c7af0`, sur push et `pull_request` (runs `51004283705` / `51004295063`, journaux lus) : logique **91/91 suites, 1838/1838 contrôles**, `infobulle-poids` **11/11**, `infobulle-perk` **109/109**, Build Analyzer **38/38**, porte **49/49 séries, 1264/1264 contrôles**, parcours **5/5 séries, 43/43 contrôles**. Tout head documentaire ultérieur est revérifié séparément dans la PR #130.
- [ ] Seconde relecture Converge de Claude après ces deux correctifs. **Ne pas fusionner.**
- [ ] Mesure après correction dans les mêmes conditions par Claude sur le Chrome d'Ory après fusion, et retour A-TESTER d'Ory : ouvertes ; statut **corrigé**, pas **vérifié**.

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

### 2 bis Correctif C1-7 — index réduit et bilingue au démarrage (21/12/2026)

**Cause prouvée (§1.5, mesures Claude sur données réelles) :** le pré-filtre persistait `normaliserRecherche(json)` pour chaque fiche complète ; les 420 M de caractères FR+EN étaient relus depuis IndexedDB et bloquaient le démarrage. C1-7 limite ce cache aux valeurs textuelles et restaure le bilingue au démarrage sur PC. **Décision Ory « Option 2 » du 21/12/2026, prioritaire sur la règle initiale EN absent :** FR à jour + EN absent → chargement automatique EN seul (`["en"]`), sans rouvrir FR ; les autres cas EN absent et le téléphone restent inchangés.

**Choix Vibe soumis à relecture, non décision d'Ory :** la raison interne de ce chargement est `absent`, sans annonce de mise à jour ni code FA-. Ce cas peut laisser EN prête sans FR ; le bouton initial et la pastille existants restent basés sur `dbFr`, et le clic initial suivant ne rouvre pas EN si elle est déjà prête. La disponibilité du bouton est testée (C4), mais ce libellé/pastille et ce choix de non-réouverture sont à valider en revue.

**Preuves rouges sur `origin/draft-ergonomie` `a0c16ca`, avant tout correctif :**
- `tests/logique/index-recherche.test.ts` : **0/24 contrôles** ; fonction d'extraction absente, ancien pré-filtre JSON et absence de persistance v4/nettoyage démontrés. Journal final : `/tmp/c1-7-rouge-index-final.log`.
- `tests/logique/demarrage-manifest.test.ts` : **16/26 contrôles** ; les décisions FR+EN et l'exception EN seul « Option 2 » échouent sur l'ancien `decider`. Journal final : `/tmp/c1-7-rouge-demarrage-final.log`.
- `tests/ui/manifest-demarrage.py` : **22/33 contrôles** sur les doubles `tests/ui/faux/` ; démarrage FR+EN, EN seul et filet après échec rouges, tandis que ajout manuel, premier chargement, échec/reprise FR et téléphone restent verts. Journal final : `/tmp/c1-7-rouge-ui-final.log`.

Ces trois rouges ont été rejoués avec les versions finales des tests sur un worktree détaché à `a0c16ca`, sans correctif de production.

- [x] Correctif limité à `search.ts`, `typeArmeSecours.ts`, `demarrage.ts` et `RechercheManifest.tsx` (fabrique EN conservée pour le bouton et le filet après échec, sans modification).
- [x] Tests ciblés verts : index **24/24**, démarrage **26/26**, UI Manifest **33/33**. Mesure sur la petite fausse base : **4 681 → 1 035 caractères**, construction par tranches **0,5 ms** ; ce chrono local n'est pas une mesure du Manifest réel. Journaux : `/tmp/c1-7-vert-index-final.log`, `/tmp/c1-7-vert-ui-final.log`.
- [x] Vérifications locales : `npx tsc -b` **0 erreur**, `npm run test:logique` **91/91 suites, 1837/1837 contrôles**, `npm run build` **OK**. Porte UI en mode CI local (`GITHUB_ACTIONS=true`, sauts documentés) : **48/48 séries, 1249/1249 contrôles**, dont Manifest **33/33** (`/tmp/c1-7-porte-ui-ci-local-final.log`). Hors mode CI, `identite-visuels` et `titre-svg` ont les mêmes échecs sur la base `a0c16ca` (reproductibilité/rendu d'images, hors C1-7), consignés dans `/tmp/c1-7-base-visuels.log`.
- [ ] Batterie CI verte sur push et pull_request ; compteurs CI à ajouter après exécution.
- [ ] PR draft vers `draft-ergonomie` : lien à ajouter après création. **Ne pas fusionner.**
- [ ] Mesure après correction dans les mêmes conditions par Claude sur la préversion après fusion, et retour A-TESTER d'Ory : ouvertes, statut **corrigé** et non **vérifié**.

## 3. Tester

- [x] Tests C1-8 locaux : logique ciblée **15/15**, poids **10/10**, infobulles **109/109**, Build Analyzer **38/38**, captures **14/14**, logique complète **91/91 suites, 1838/1838 contrôles**, `npx tsc -b` **0 erreur**, build **OK**, porte **49/49 séries, 1263/1263 contrôles**, parcours **5/5 séries, 43/43 contrôles**. CI GitHub verte sur le head de code `7c1e429` avec les mêmes compteurs ; tout head documentaire ultérieur est constaté séparément dans la PR #130.
- [x] Test du §2 vert : `demarrage-manifest.test.ts` **27/27**, `anglais-a-la-demande.test.ts` **11/11**, `manifest-demarrage.py` **28/28** sur les fausses bases. Revue du bouton manuel : **26/28 rouge avant ajout**, puis **28/28 vert**.
- [x] Test de la relecture PR #127 : `manifest-demarrage.py` **33/33** après le correctif `97eb8e8` ; `npx tsc -b` **0 erreur**, logique **90/90 suites, 1814/1814 contrôles**, `npm run build` **OK**.
- [x] Tests C1-7 locaux : `index-recherche.test.ts` **24/24**, `demarrage-manifest.test.ts` **26/26**, `manifest-demarrage.py` **33/33** ; logique complète **91/91 suites, 1837/1837 contrôles**, `npx tsc -b` **0 erreur**, `npm run build` **OK**, porte UI en mode CI local **48/48 séries, 1249/1249 contrôles**. La CI GitHub C1-7 reste à constater séparément.
- [x] Mesure refaite dans les mêmes conditions (rechargement connecté), en alternance avec le public 0.10.0 dans la même séance — **Claude, Chrome d'Ory, 22/12/2026** : après C1-7, indexation FR 0,3 s et EN 0,2 à 0,6 s (au lieu de 2 à 3 s et 7 s), recherche bilingue prête 8 s plus tôt (§1.7) ; après C1-8, 31 513 éléments au lieu de 41 236, rendu après l'inventaire 2,2 à 2,9 s, au niveau du public (§1.8, §1.9). Le blocage cumulé reste de 12 à 14 s des deux côtés (cause commune, reportée au chantier performance).
- [x] Batterie complète verte ; CI verte — locaux : `npx tsc -b` **0 erreur**, logique **90/90 suites, 1814/1814 contrôles**, `npm run build` **OK**, porte UI en mode CI **47/47 séries, 1200/1200 contrôles**, parcours **5/5, 43/43** ; **CI GitHub verte sur `280b07c`, deux contrôles sur push et pull_request** (runs `50719405791` / `50719437950`) : logique **90/90, 1814/1814**, `anglais-a-la-demande` **11/11**, `demarrage-manifest` **27/27**, `manifest-demarrage` **28/28**, porte **47/47 séries, 1200/1200**, parcours **5/5, 43/43**
- [x] CI du correctif de relecture `97eb8e8` — **deux contrôles verts sur push et pull_request** (runs `50733112658` / `50733120078`, journaux lus) : logique **90/90 suites, 1814/1814 contrôles**, `manifest-demarrage` **33/33**, porte **47/47 séries, 1205/1205 contrôles**, parcours **5/5 séries, 43/43 contrôles**
- [ ] Ligne A-TESTER : « la page répond pendant le chargement » ; retour d'Ory consigné

## 4. Traçabilité

- Commit / PR : `280b07c`, `97eb8e8` / PR #127, branche `draft-ergo-c1-5-chargement` ; C1-7 : branche `draft-ergo-c1-7-index`, commit et PR draft à renseigner après livraison ; C1-8 : branche `draft-ergo-c1-8-infobulle-unique`, cadrage/preuves `6535278` et `954d775`, correctif `7c1e429` / PR draft **#130**. ; livraison : PR #129 (C1-7, fusion `8842359`) et PR #130 (C1-8, fusion `1c7b696`), livrées en 0.11.0.
- Entrée DEVLOG : 21/12/2026 — CHANTIER C1-5 et 21/12/2026 — RELECTURE PR #127 : C1-5 (bouton manuel « Ajouter l'anglais ») ; 21/12/2026 — CHANTIER C1-7 (index réduit + bilingue au démarrage) ; 22/12/2026 — CHANTIER C1-8 (infobulle unique).
- Leçon proposée pour l'annexe de la Constitution : mesurer le temps de chargement (blocages) à chaque version qui touche aux données du jeu.
