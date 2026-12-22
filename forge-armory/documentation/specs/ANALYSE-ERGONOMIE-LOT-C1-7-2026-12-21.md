# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-7 (index réduit + bilingue au démarrage)

**Étape :** Analyze — voir [`../methode/README.md`](../methode/README.md) §2, étape 8.
**Documents analysés :** mission C1-7 et mesures/décisions d'Ory du 21/12/2026 · spec C1 · Tasks C1-7 · Constitution · fiche `BUG-BLOCAGE-CHARGEMENT-2026-12-19.md` · code de `origin/draft-ergonomie` au commit `a0c16ca` et règles de `origin/main`.
**Fait par :** Vibe (codeur) — relecture Converge par Claude sur la PR.

> But : contrôler avant la première ligne de code de production que la spec, les tâches et le code réel disent la même chose. Règle de passage : aucun constat bloquant ouvert.

---

## 1. Contrôles faits avant le code

1. **Cause et périmètre** : les mesures §1.5 fournies par Claude invalident le diagnostic initial §1.3 centré sur l'ouverture SQLite. Le correctif C1-7 vise la copie normalisée du JSON complet dans `search.ts` et rétablit le bilingue au démarrage décidé par Ory ; il ne touche ni à SQLite, ni à `perkSource`, ni aux pistes B/C.
2. **Couverture** : critère 23 → T02/T06/T07/T10 ; critère 24 → T03/T04/T08/T09/T10, la mesure Chrome restant explicitement à Claude. Chaque modification de production est précédée par un test rouge.
3. **Extraction** : `texteRecherchableDefinition` devra parcourir les valeurs des objets et tableaux, exclure les chaînes vides, `/common…` et `http…`, ignorer clés/nombres/booléens/`null`, conserver `flavorText`, joindre par `\n` puis appliquer `normaliserRecherche`.
4. **Lecteurs** : le renommage `jsonNormalise` → `texteNormalise` concerne les deux constructions, `rechercherDansManifest`, `diagnostiquerCorrespondances`, `typeArmeSecours.ts` et les tests qui figent l'ancien nom. `json?` reste uniquement en mémoire pendant la construction.
5. **Persistance** : les clés v4 contiendront `{ id, texteNormalise }`. Les écritures seront attendues avant le nettoyage ; en cas d'échec d'écriture ou d'annulation, les anciens index ne seront pas supprimés. Le filtre portera sur les clés textuelles `search_` hors `search_v4_` dans le seul magasin `searchIndex`, ce qui exclut `perkSource_…` et les autres magasins.
6. **Article X — exception explicite** : `search_v3_…` → `search_v4_…` est un renommage de cache technique recalculé intégralement depuis les données publiques Bungie, déjà versionné par le passé. Aucune donnée utilisateur, aucun build/export et aucune clé `sqlite_fr_v2` / `sqlite_en_v2` ne change. Cette exception demandée par Ory est consignée ici et devra l'être dans la PR.
7. **Démarrage PC** : retour aux règles `origin/main` quand EN est en cache : FR+EN à jour → chargement des deux ; au moins une langue présente périmée → chargement des langues présentes et retéléchargement de celles qui sont périmées. **Clarification d'Ory du 22/12/2026, qui remplace la lecture « Option 2 » du 21/12** : FR à jour + EN absent → FR ouvert depuis le cache puis EN téléchargé automatiquement (`charger ["fr", "en"]`, raison `absent`, sans annonce de mise à jour). FR périmé + EN absent reste FR seul avec le bouton ; premier lancement FR absent et téléphone inchangés.
8. **Filets EN** : le chemin normal FR+EN utilise le démarrage ; `anglaisALaDemande.ts` reste utilisé par le bouton manuel EN absent et par la première recherche après un échec EN au démarrage. Les textes affichés existants ne changent pas.
9. **Fixtures et mesures** : les tests utiliseront `manifestArmesDeTest()` et de petites définitions ajoutées dans la suite, sans données Bungie réelles. La comparaison des 30 recherches réelles (28/30 identiques, `perk`/`icon` en bruit retiré, aucune ligne gagnée) est **fournie par Claude et non refaite localement**. Seul le temps de construction sur la fausse base sera mesuré par Vibe et rapporté comme tel.
10. **Constitution** : Articles I/II (aucun calcul métier ni écriture Bungie), III (tests d'abord), V (fichiers listés), VI (textes repris), VIII (pas de worker ni refonte), IX (vrai composant dans le test UI), X (exception de cache justifier ci-dessus), XIII (fiche et preuves rouges).

## 2. Constats

| N° | Sévérité | Constat | Correction | Décision |
|---|---|---|---|---|
| 1 | Important | La fiche locale ne contient pas encore le §1.5 annoncé par la mission et son §1.3 présente encore l'ouverture SQLite comme cause retenue | Ajouter §1.5 avec les mesures fournies et marquer §1.3 comme diagnostic initial supersédé, sans réécrire l'historique | Résolu dans les documents avant code |
| 2 | Important | L'Article X de la spec C1-5 interdisait toute nouvelle clé et citait `search_v3_…`, alors que C1-7 demande explicitement v4 | Documenter l'exception limitée au cache recalculé dans Analyze/PR et harmoniser la spec, sans toucher aux clés utilisateur | Décision d'Ory du 21/12/2026 |
| 3 | Important | `indexerManifest` ne fournit pas de point d'injection IndexedDB et ses `put` ne sont pas attendus : difficile de prouver un nettoyage après écriture réussie | Ajouter seulement une injection de test optionnelle et attendre les écritures ; tester succès, échec et conservation de `perkSource_…` | Assistant, infrastructure de test sans changement de comportement nominal |
| 4 | Important | La règle initiale « EN absent jamais téléchargé en douce » et `origin/main` ne prévoyaient pas le cas FR à jour + EN absent demandé ensuite | Question posée avant le code ; appliquer la clarification Ory du 22/12 : FR ouvert depuis le cache puis EN téléchargé automatiquement, sans étendre ce comportement au cas FR périmé + EN absent | **Ory, 22/12/2026 : clarification « FR cache + EN automatique »** — résolu |
| 5 | Mineur | Le critère 23 cite 30 recherches réelles mais les nouveaux tests locaux utilisent une fausse base | Ne revendiquer aucune nouvelle mesure réelle ; rapporter séparément les chiffres fournis par Claude et les contrôles sur fausse base | Résolu dans Analyze et future PR |

## 3. Bilan

- Critères d'acceptation : **2** (23–24), couverts par des tâches de test et de code : **2 (100 %)**, la mesure Chrome du 24 restant ouverte pour Claude.
- Constats : **0 bloquant ouvert**, **4 importants avec correction prévue ou décision consignée**, **1 mineur résolu**.
- **Verdict : ✅ prêt à écrire les tests puis à coder**, sans question de comportement ouverte. Le cas FR à jour / EN absent est tranché par la clarification Ory du 22/12 au contrôle 7 et dans le constat 4.

## 4. Preuves et résultats

- **Rouge final rejoué sur `a0c16ca` avec les tests finaux, sans correctif** : `index-recherche.test.ts` **0/24** (`/tmp/c1-7-rouge-index-final.log`), `demarrage-manifest.test.ts` **16/26** (`/tmp/c1-7-rouge-demarrage-final.log`), `manifest-demarrage.py` **22/33** (`/tmp/c1-7-rouge-ui-final.log`). Les doubles IndexedDB/réseau et la fausse base sont utilisés ; le premier rouge index signale aussi l'absence du point d'injection, pas une mesure sur le compte d'Ory.
- **Vert local après correctif** : index **24/24**, démarrage **26/26**, UI Manifest **33/33** ; `npx tsc -b` **0 erreur**, `npm run test:logique` **91/91 suites, 1837/1837 contrôles**, `npm run build` **OK**. Journaux : `/tmp/c1-7-vert-index-final.log`, `/tmp/c1-7-vert-ui-final.log`, `/tmp/c1-7-logique-final.log`, `/tmp/c1-7-build-final.log`.
- **Fausse base uniquement** : le pré-filtre passe de **4 681 à 1 035 caractères** sur les définitions de la suite ; la construction par tranches mesurée dans `index-recherche.test.ts` prend **0,5 ms** sur cette petite fixture (`/tmp/c1-7-vert-index-final.log`). Ce chrono n'est ni une mesure du Manifest réel ni une promesse de performance en Chrome. Les 420 M → 24 M, 2,2 s → 0,2 s et 28/30 recherches restent des chiffres **fournis par Claude, non refaits par Vibe**.
- **Porte UI locale en mode CI** (`GITHUB_ACTIONS=true`, sauts documentés des scripts) : **48/48 séries, 1249/1249 contrôles**, dont Manifest **33/33** (`/tmp/c1-7-porte-ui-ci-local-final.log`). Hors mode CI, `identite-visuels` **13/14** et `titre-svg` **8/10** échouent sur des contrôles de reproductibilité/rendu d'images ; les mêmes échecs sont reproduits sur `a0c16ca` (`/tmp/c1-7-base-visuels.log`) et sont hors C1-7. Ils ne sont ni corrigés ni présentés comme verts dans cette PR ; les compteurs CI GitHub du head de relecture sont consignés ci-dessous.
- **Converge tour 1 (Claude, `f262892`) : EN chargé sans FR → corrigé.** La clarification Ory du 22/12 impose FR depuis le cache puis EN téléchargé automatiquement ; l'ancienne lecture « Option 2 » est annulée.
- **Rouge de relecture sur `f262892`, tests adaptés avant correctif** : `demarrage-manifest.test.ts` **23/26** (`/tmp/c1-7-relecture-rouge-logique.log`) et `manifest-demarrage.py` **30/34** (`/tmp/c1-7-relecture-rouge-ui.log`). Les échecs montrent `charger:en`, l'absence d'ouverture/notification FR, le bouton initial encore présent et le champ FR indisponible.
- **Vert après le correctif de relecture** : logique **26/26**, UI **34/34**, dont C1 à C5 (FR puis EN, FR notifié, succès sans bouton/bandeau et échec EN avec FR utilisable, bouton de reprise et aucun code FA-). Journaux : `/tmp/c1-7-relecture-vert-ui.log` et `/tmp/c1-7-relecture-logique-final.log`.
- **CI GitHub verte sur `53bc1fb`, les deux contrôles sur les deux événements** (runs `50929584941` push + `50929595079` pull_request, journaux lus) : logique **91/91 suites, 1837/1837 contrôles**, `demarrage-manifest` **26/26**, `index-recherche` **24/24**, `manifest-demarrage` **34/34**, porte **48/48 séries, 1250/1250 contrôles**, parcours **5/5 séries, 43/43 contrôles**.
- **Reste ouvert** : nouvelle relecture Converge, mesure après correction dans le Chrome d'Ory par Claude et retour A-TESTER. La fiche reste **corrigé**, pas **vérifié**.
