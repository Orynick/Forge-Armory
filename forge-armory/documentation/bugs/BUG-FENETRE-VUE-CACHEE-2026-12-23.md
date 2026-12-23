# BUG — fenêtre restée affichée après un changement de vue

**Étape :** Bug fix (diagnostiquer → corriger → tester) — voir [`../methode/README.md`](../methode/README.md) §6.
**Fichier cible :** `documentation/bugs/BUG-FENETRE-VUE-CACHEE-2026-12-23.md`, référencé dans `documentation/bugs/INDEX.md`.
**Date du signalement :** 2026-12-23 — **Signalé par :** Ory, pendant la recette 0.11.0 (site public).
**Version concernée :** 0.11.0 — site et `.exe` (régression introduite par C1-9, PR #131, commit `ef8b8db`).
**Statut :** **diagnostiqué**.

> But : ne jamais passer directement du signalement au correctif. On **prouve la cause**, on corrige **juste cette cause**, puis on vérifie que **le symptôme d'origine** a disparu.

---

## 1. Diagnostiquer

### 1.1 Symptôme (mots d'Ory)

> « Pop-up détails d'une arme. Si je clique sur le bouton d'accès à la Forge, je vois l'arrière-plan bouger mais rien d'autre. De plus, cliquer sur fermer ou à côté de la pop-up fait revenir dans le Build Analyzer. »

### 1.2 Reproduction (Claude, site public v0.11.0, 23/12/2026)

1. Build Analyzer › Mon Inventaire : « Détails » sur une arme légendaire possédée (ex. « Fusil à pompe éprouvé de Hawthorne »).
2. Dans la fenêtre, cliquer « Forge : choisir les perks de cette arme ».
3. Observer : l'adresse passe à `/forge`, la Forge ouvre **sa** fenêtre Détails sur la même arme (boutons « Retour à Build Analyzer », « Mettre dans Mon Build »)… et la fenêtre du Build Analyzer **reste affichée** : **deux fenêtres** `position: fixed` sont enfants de `<body>`.
4. « Fermer » : la fenêtre de la Forge se ferme, celle du Build Analyzer réapparaît (on croit être revenu au Build Analyzer, l'adresse reste `/forge`). Un second « Fermer » la ferme.

**Résultat obtenu :** deux fenêtres empilées, fermeture en deux temps, impression de retour au Build Analyzer. **Résultat attendu (comportement 0.10.0, choix d'Ory du 23/12/2026, option 1) :** seule la fenêtre de la Forge est visible ; la fenêtre du Build Analyzer est cachée avec sa vue et réapparaît telle quelle au retour dans le Build Analyzer.
**Reproduit :** oui.

### 1.3 Cause

- **Cause retenue :** C1-9 (PR #131, `ef8b8db`) rend `FenetreDetailsPiece`, `Modale` et `RappelDoctrine` par `createPortal(contenu, document.body)` pour passer au-dessus des titres de blocs. Or la vue Build Analyzer n'est **pas démontée** quand on change de vue : elle est **masquée** (`DashboardPage.tsx`, `<div style={{ display: vue === "analyseur" ? "block" : "none" }}>`, choix du 28/09/2026 pour garder inventaire, Manifest et recherche). Avant C1-9, une fenêtre ouverte dans cette vue était masquée avec elle ; depuis C1-9, elle vit dans `<body>`, hors du `div` masqué, et **reste visible**.
- **Preuve :** sur le site public 0.11.0, après l'étape 2, `document.querySelectorAll('body > div')` contient deux `div` `position: fixed` portant la fenêtre de l'arme : l'une avec « Forge : choisir les perks » (Build Analyzer), l'autre avec « Retour à Build Analyzer » (Forge). Fermer la seconde laisse la première ; l'adresse reste `/forge`.
- **Hypothèses écartées :** le bouton Forge ne rouvre pas deux fois la même fenêtre (`ouvrirForge` ne fait que `setCibleForge` + `navigate`) ; les autres vues (Forge, Legendarium, Load-outs, Compte, Optimiseur) sont montées conditionnellement (`{vue === "forge" && …}`) : leurs fenêtres sont démontées avec elles, elles ne sont pas touchées.
- **Même cause, autres chemins :** tout changement de vue pendant qu'une fenêtre de la vue Build Analyzer est ouverte (bouton « Lore » d'un objet, bouton Précédent du navigateur) ; mêmes effets pour `Modale` et `RappelDoctrine` ouverts dans cette vue (Mon Build, Mon Inventaire, tiroir Load-outs).

### 1.4 Périmètre du correctif

- Fichiers à toucher : un petit contexte « vue visible » (nouveau fichier), `DashboardPage.tsx` (fournit le contexte autour de la vue Build Analyzer), `FenetreDetailsPiece.tsx`, `Modale.tsx`, `RappelDoctrine.tsx` (se cachent quand leur vue est cachée), un test d'interface, `PORTE-RELEASE.txt`, version 0.11.1, DEVLOG, `bugs/INDEX.md`.
- Ce qui ne doit pas changer : le portail vers `document.body` et les `z-index` de C1-9 (les fenêtres restent au-dessus des titres de blocs) ; l'état de la fenêtre cachée (elle reste montée et ouverte) ; les autres vues ; `ouvrirForge` ; la navigation.
- **Trivial au sens du README §5 ?** non (plus de 3 fichiers, UI validée) → branche `draft-bug-fenetre-vue-cachee` + PR vers `main` + `CHECKLIST-livraison.md`.

## 2. Corriger

- [ ] **Test qui reproduit le bug écrit d'abord**, et constaté **rouge** avant le correctif (`tests/ui/`)
- [ ] Correctif limité à la cause prouvée
- [ ] Commentaire `FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - …` / `EN: …` dans le code

Ce qui a été changé : …

## 3. Tester

- [ ] Le test du §2 est maintenant **vert**
- [ ] Le **symptôme d'origine** (§1.1) ne se produit plus, en refaisant la reproduction du §1.2
- [ ] Batterie complète verte : `npx tsc -b` 0 · `npm run test:logique` N/N · `npm run build` OK · porte de release N/N · CI verte
- [ ] Ligne ajoutée à l'A-TESTER 0.11.1, puis retour d'Ory consigné

## 4. Traçabilité

- Commit / PR : …
- Entrée DEVLOG : …
- Leçon proposée pour l'annexe de la Constitution : oui — « Une fenêtre rendue hors de sa vue (portail) doit suivre la visibilité de sa vue : une vue masquée et non démontée doit masquer ses fenêtres. Toute sortie d'un élément de son conteneur se vérifie en changeant de vue. »
