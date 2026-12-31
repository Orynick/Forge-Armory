# CHECKLIST de la spec — <slug du chantier>

**Étape :** Checklist (qualité de la spec) — voir [`../README.md`](../README.md) §2, étape 3.
**Où ça s'écrit :** en fin de spec, section **« Checklist de la spec »**, ou dans `documentation/specs/CHECKLIST-SPEC-<SLUG>-<AAAA-MM-JJ>.md` si elle est longue.

> But : tester le **texte** de la spec comme on teste du code (« des tests unitaires pour le français »). Cette checklist ne vérifie **pas** le code — c'est le rôle de [`CHECKLIST-livraison.md`](CHECKLIST-livraison.md). Chaque case non cochée donne une correction de la spec, ou une question pour l'étape Clarify.

---

## Complétude

- [ ] L'objectif dit ce que **l'utilisateur** y gagne, en une phrase
- [ ] Chaque comportement attendu a au moins un critère d'acceptation
- [ ] Chaque critère d'acceptation se rattache à un comportement attendu (aucun critère orphelin)
- [ ] Les cas limites sont traités : non connecté, Manifest absent ou en chargement, liste vide, erreur Bungie, session expirée
- [ ] Site, `.exe` et téléphone : la spec dit si le comportement est le même, sinon ce qui diffère
- [ ] Le hors périmètre est explicite (Article V)

## Clarté

- [ ] Aucun mot vague sans valeur (« rapide », « lisible », « si possible », « etc. ») — sinon chiffre ou exemple
- [ ] Les textes affichés sont écrits mot pour mot, au vouvoiement (décision du 11/12/2026)
- [ ] Les noms des écrans, boutons et blocs sont ceux de l'appli (pas un nom inventé)
- [ ] Un codeur qui n'a pas suivi la conversation peut coder sans poser de question

## Cohérence

- [ ] Aucune contradiction entre deux sections (comportement, critères, périmètre)
- [ ] Les fichiers listés au périmètre suffisent pour réaliser les comportements
- [ ] Aucune règle métier tirée d'un seul exemple (Article VI)
- [ ] Les décisions d'Ory citées sont datées et fidèles à ses mots

## Conformité à la Constitution

- [ ] Article I : aucun calcul confié à l'IA
- [ ] Article II : écriture chez Bungie déclarée comme Phase 2, avec ses garde-fous (confirmation explicite), ou absente
- [ ] Article III : la spec prévoit les tests de logique si la logique change
- [ ] Article X : rien d'interne ne fuit dans les builds enregistrés, exportés ou partagés ; aucun identifiant protecteur renommé
- [ ] Aucune UI déjà validée par Ory déplacée ou modifiée sans son accord (Article VI)
- [ ] Article XIV : la section « Conformité ergonomique » cite les règles concernées, ou dit « Sans objet »
- [ ] Article XIV : toute exception porte l'accord d'Ory, écrit dans la spec

## Testabilité

- [ ] Chaque critère d'acceptation est vérifiable par Ory (A-TESTER) ou par un test automatique, avec le résultat attendu écrit
- [ ] Les données de test nécessaires existent (faux inventaire, compte réel, Manifest) ou sont prévues

## Résultat

| Case non cochée | Correction faite dans la spec / question envoyée à Clarify |
|---|---|
| ... | ... |
