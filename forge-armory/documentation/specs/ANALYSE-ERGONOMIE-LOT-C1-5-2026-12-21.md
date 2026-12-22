# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-5 (anglais à la demande)

**Étape :** Analyze — voir [`../README.md`](../README.md) §2, étape 8.
**Documents analysés :** Spec C1 validée · mission C1-5 d'Ory du 21/12/2026 · Tasks C1-5 · Constitution · fiche `BUG-BLOCAGE-CHARGEMENT-2026-12-19.md` · code de `origin/draft-ergonomie` au commit `5b54515`.
**Fait par :** Vibe (codeur) — relecture Converge par Claude sur la PR.

> But : contrôler, **avant la première ligne de code**, que la spec, les tâches et le code réel disent la même chose. Règle de passage : **aucun constat « Bloquant » ouvert** avant de coder.

---

## 1. Contrôles faits

1. **Couverture** : critère 19 → T02/T04/T06/T08 ; critère 20 → T03/T07/T08 ; critère 21 → T02/T03/T04/T06/T07/T08 ; critère 22 → T10 laisse explicitement la mesure à Claude, sans tâche de code. Chaque tâche de code est précédée par son test.
2. **Périmètre** : les trois sources prévues sont `demarrage.ts`, `RechercheManifest.tsx` et le nouveau `anglaisALaDemande.ts`. `download.ts` et `search.ts` sont lus mais ne doivent pas changer : `assurerManifestAJour` conserve les clés `sqlite_en_v2` et enregistre `ouverture (EN)` ; `indexerManifest` conserve `search_v3_…`.
3. **Code réel** : `decider` charge actuellement FR+EN sur PC dans plusieurs cas ; `chargerLangues` ouvre FR, indexe FR/perks, pose `dbFr`, puis ouvre et indexe EN ; la ligne au-dessus du champ dépend seulement de `dbEn`. Le bouton manuel appelle bien FR+EN sur PC et FR seul sur téléphone.
4. **Point d'intégration** : la préparation doit être déclenchée par le texte (≥ 2 caractères), pas par le seul constat d'un mot anglais. La relance doit utiliser le dernier texte/mode/catégorie et la base EN nouvellement prête, sans attendre un rendu React supplémentaire. Les recherches en debounce sont annulées avant cette relance.
5. **Fixtures UI** : `creerFausseDb` sait servir de vraies requêtes `prepare`/`step` à `rechercherBilingue`. Le double actuel renvoie toutefois la même base pour FR et EN et neutralise l'indexation. T04 ajoute donc deux petites bases factices distinctes (même hash, « Dévoration » / « Devour ») dans `entree-manifest-demarrage.tsx` et leur sélection par langue dans `tests/ui/faux/download.ts` ; ce sont des exceptions d'infrastructure de test à justifier dans la PR, sans données de production.
6. **Constitution** : Article I (aucun calcul métier nouveau), II (aucune écriture Bungie), III (tests d'abord), V (exceptions de fixtures/docs listées), VI (textes repris mot pour mot), VIII (une fabrique sans React réutilisable en C2, pas de worker ni refonte), IX (test UI réel du composant), X (aucune clé nouvelle/renommée), XIII (fiche et preuves rouges avant correctif).
7. **Mesures** : aucun chiffre du Chrome d'Ory n'est inventé. Les compteurs rouges/verts locaux proviennent des suites et de la fausse base ; ils seront identifiés comme tels. La mesure avant/après réelle et le retour A-TESTER restent ouverts.
8. **Question de comportement tranchée** : pour `etatCachesManifests(["en"]) === null`, **Ory a choisi le 21/12/2026 de ne rien télécharger, d'afficher la ligne « recherche en français uniquement » sans code FA- et de retenter à la recherche suivante**. L'état inconnu suit donc le même chemin que « absent » pour la préparation, sans mémoriser un échec définitif.
9. **Précision Ory après le premier vert UI** : sur PC, le bouton manuel **« Charger les données du jeu (FR + EN) » reste accessible tant que `dbEn` est vide**, y compris après un démarrage FR seul avec EN absent et après un échec de préparation ; il disparaît une fois EN chargé. Téléphone inchangé. Sans cela, un utilisateur avec seulement le cache FR ne pourrait plus ajouter EN manuellement.

## 2. Constats

**Sévérité :** **Bloquant** · **Important** · **Mineur**.

| N° | Sévérité | Contrôle | Où | Constat | Correction proposée | Décision |
|---|---|---|---|---|---|---|
| 1 | Bloquant | Comportement non spécifié | Spec §2.9 ; `etatCachesManifests` | Si l'état EN est `null` pendant une recherche, la spec ne dit pas si la recherche suivante doit réessayer | Question posée avant les tests et le code ; implémenter ligne FR seule, aucun téléchargement/FA- et nouvel essai à la recherche suivante | **Ory, 21/12/2026 : « Réessayer à la recherche suivante »** — résolu |
| 2 | Important | Périmètre / testabilité | §3.1 C1-5 ; doubles UI | Le double actuel ne peut pas prouver un résultat trouvé via un vrai faux Manifest anglais distinct | Ajouter uniquement les fixtures T04 et les justifier dans la PR | Assistant (infrastructure de test) |
| 3 | Important | Concurrence | `RechercheManifest.tsx` | Deux frappes pendant la préparation ne doivent ni ouvrir deux fois EN ni relancer une ancienne requête | Promesse partagée dans T07 + garde d'appel et refs du dernier critère dans T08 ; contrôle UI/logique | Assistant, comportement déjà spécifié |
| 4 | Mineur | Traçabilité | Fiche §2 | Le relevé Chrome d'Ory avant correctif n'est pas encore consigné dans la copie locale | Laisser la case ouverte pour Claude ; ne pas la cocher à sa place | Claude |
| 5 | Important | Accès au chargement manuel | Spec §2.9 ; rendu `!dbFr` | Après le démarrage FR seul, le bouton FR+EN disparaîtrait avec `dbFr`, supprimant le seul moyen manuel d'ajouter EN absent | Question posée ; conserver le bouton sur PC tant que `dbEn` est vide, avec contrôle UI avant modification | **Ory, 21/12/2026 : « Oui, tant que EN est absent »** — résolu |

## 3. Bilan

- Critères d'acceptation : **4** (19 à 22), couverts par une tâche : **4** (100 %, dont 22 explicitement réservé à Claude).
- Constats : **0 bloquant ouvert**, **3 importants** (2 avec correction prévue, 1 résolu par Ory), **1 mineur**.
- **Verdict : ✅ prêt à coder** (0 bloquant ouvert), avec la décision « état inconnu → nouvel essai à la recherche suivante » consignée.

## 4. Suite donnée

- Tour Converge C1-4 rapporté mot pour mot en haut de `CONVERGENCE-ERGONOMIE-LOT-C1.md`.
- Réponse d'Ory du 21/12/2026 reportée dans le constat 1 et le contrôle 8 : état inconnu → aucun téléchargement/FA-, ligne FR seule, nouvel essai à la recherche suivante. Analyze désormais à **0 bloquant ouvert**.
- Précision d'Ory du 21/12/2026 reportée dans le constat 5 et le contrôle 9 : bouton manuel FR+EN accessible sur PC tant que EN n'est pas chargé ; T08 et le test UI mis à jour.
- **Résultats après correctif** : rouges initiaux 16/27, 0/11 (module absent), 17/26 → verts 27/27, 11/11, 28/28. Revue du bouton manuel : 26/28 avant ajout → 28/28. Batterie locale : tsc 0 erreur, build OK, 90/90 suites, 1814/1814 contrôles ; porte UI mode CI 47/47 séries, 1200/1200, parcours 5/5, 43/43. **CI GitHub verte sur les deux contrôles et les deux événements** (runs `50719405791` push + `50719437950` pull_request) : `anglais-a-la-demande` 11/11, `demarrage-manifest` 27/27, `manifest-demarrage` 28/28, porte 1200/1200, parcours 43/43. Fiche et INDEX passent à **« corrigé »** ; mesure Claude après correctif et retour A-TESTER d'Ory restent ouverts.
