# TÂCHES — ergonomie lot C1, sous-lot C1-5 (blocage au chargement : anglais à la demande)

**Étape :** Tasks (découpage en tâches) — voir [`../README.md`](../README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` (validée) — §2.9, §3.1 « C1-5 », §5 critères 19 à 22.
**Fiche Bug fix :** `documentation/bugs/BUG-BLOCAGE-CHARGEMENT-2026-12-19.md`.
**Branche :** `draft-ergo-c1-5-chargement`, créée depuis `origin/draft-ergonomie` (`5b54515`, fusion de C1-4/PR #126), PR vers `draft-ergonomie`.

> Tests écrits et constatés rouges avant le correctif. Le relevé `DUREES_DERNIER_CHARGEMENT` sur le Chrome d'Ory et la mesure après correctif sont faits par Claude ; tout relevé local utilise exclusivement les fausses bases de test et est identifié comme tel.

---

## Règles

- Numérotation `T01`, `T02`… dans l'ordre d'exécution ; une tâche ajoutée plus tard prend le numéro suivant.
- Chaque tâche cite le ou les critères d'acceptation servis.
- `[P]` = peut se faire en parallèle d'une autre tâche (fichiers différents, aucune dépendance).
- Les tests de logique et d'interface précèdent le code ; leurs compteurs rouges sont consignés dans la fiche et la PR.

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Rapporter le tour Converge C1-4 fourni par Ory ; écrire Tasks + Analyze avant le code et faire trancher le cas « état du cache anglais inconnu » | `documentation/specs/CONVERGENCE-ERGONOMIE-LOT-C1.md`, Tasks/Analyze C1-5 | — | méthode §2 et §6 | [x] |
| T02 [P] | Mettre à jour les tests de démarrage : sur PC, FR à jour → `charger ["fr"]` quel que soit l'état EN ; FR périmé → `retélécharger ["fr"]` ; jamais `"en"` ; téléphone inchangé | `tests/logique/demarrage-manifest.test.ts` | T01 | §5.19, §5.21 | [x] |
| T03 [P] | Écrire les tests de la nouvelle préparation : promesse partagée par deux appels rapprochés puis mémorisée après succès ; absent → rien ; échec → nouvel essai ; téléphone → jamais ; périmé → assurance à jour puis ouverture/indexation dans l'ordre | `tests/logique/anglais-a-la-demande.test.ts` | T01 | §5.20, §5.21 | [x] |
| T04 [P] | Mettre à jour le test UI : démarrage FR seul sans `ouverture (EN)`, première recherche avec résultats FR puis textes exacts de préparation/activation, mot anglais trouvé via EN ; absent et échec sans code FA ; ajouter le faux Manifest anglais minimal et les doubles nécessaires | `tests/ui/manifest-demarrage.py`, `tests/ui/entree-manifest-demarrage.tsx`, `tests/ui/faux/download.ts` | T01 | §5.19, §5.21 | [x] |
| T05 | Exécuter T02–T04 sur la base sans correctif et consigner les compteurs rouges exacts dans la fiche | `documentation/bugs/BUG-BLOCAGE-CHARGEMENT-2026-12-19.md` | T02, T03, T04 | Bug fix §6, §5.19–21 | [x] |
| T06 | Corriger `decider` : sur PC comme sur téléphone, seule la décision FR est prise au démarrage ; EN n'est ni ouvert ni retéléchargé | `src/lib/manifest/demarrage.ts` | T05 | §2.9, §5.19, §5.21 | [x] |
| T07 | Créer la fabrique sans interface `anglaisALaDemande.ts` : état du cache, promesse mémorisée, partage des appels, réinitialisation après absent/échec, jamais sur téléphone ; option de chargement manuel forcé | `src/lib/manifest/anglaisALaDemande.ts` | T05 | §2.9, §5.20, §5.21 | [x] |
| T08 | Brancher la préparation dans `RechercheManifest` à partir de 2 caractères : résultats FR immédiats, texte de préparation exact, ouverture + indexation EN et durées, relance avec le dernier critère, texte bilingue exact ; échec silencieux sans FA ; bouton manuel FR+EN inchangé et **restant accessible sur PC tant que EN est absent** (décision Ory du 21/12) ; pastille de diagnostic inchangée | `src/components/RechercheManifest.tsx` | T06, T07 | §2.9, §5.19–21 | [x] |
| T09 | Faire passer les tests ciblés verts et les non-régressions liées au Manifest ; vérifier les textes mot pour mot et l'absence de nouvelle clé de stockage | tests T02–T04 et suites liées | T08 | §5.19–21, Article X | [x] |
| T10 | Exécuter `npx tsc -b`, `npm run test:logique`, `npm run build` ; relever le diff ; passer la fiche à « corrigé » sans cocher les mesures Claude/retour Ory ; mettre à jour INDEX, TODO §0 et DEVLOG | tous les fichiers du sous-lot | T09 | §5.22, §6 | [x] |
| T11 | Committer par chemins, pousser `draft-ergo-c1-5-chargement`, ouvrir la PR draft avec Tasks/Analyze/preuves rouges/exceptions, attendre les deux contrôles CI verts et reporter les compteurs exacts | tous les fichiers du sous-lot | T10 | §6 | [x] |

## Ajoutées par Converge

| N° | Tâche | Fichiers | Bilan Converge d'origine | Fait |
|---|---|---|---|---|
| T12 | Remplacer les contrôles du bouton manuel : EN en cache → aucun bouton ; EN absent → libellé exact, clic EN seul sans réouverture FR, recherche relancée ; échec → bouton visible sans FA- ; prouver les rouges sur le code `2e78673` | `tests/ui/manifest-demarrage.py` | Tour Converge C1-5 n° 1 | §2.9, §5.19–21 | [x] |
| T13 | Corriger le bouton quand FR est chargé : lire l'état du cache EN après FR et après chaque tentative, afficher le libellé exact seulement si EN absent/inconnu ou après échec, et n'appeler que la préparation EN forcée | `src/components/RechercheManifest.tsx` | T12 | §2.9, §5.19–21 | [ ] |
| T14 | Reporter la décision mot pour mot dans la spec §2.9, répondre sous le tour Converge et consigner preuves, correctif et vérifications dans la fiche et le DEVLOG | `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md`, `CONVERGENCE-ERGONOMIE-LOT-C1.md`, fiche de bug, `DEVLOG.md` | T13 | §2.9, Bug fix §6 | [ ] |
| T15 | Exécuter tsc, batterie logique, build et tests UI ; pousser la même branche, attendre les deux contrôles CI et mettre à jour la PR #127 avec les compteurs | tests, CI, PR #127 | T14 | §5.22, §6 | [ ] |
| T.. | ... | ... | CONVERGENCE du AAAA-MM-JJ, écart n° … | [ ] |
