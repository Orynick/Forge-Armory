# BUG — premier clic perdu dans la Doctrine

**Étape :** Bug fix (diagnostiquer → corriger → tester) — voir [`../methode/README.md`](../methode/README.md) §6.
**Fichier cible :** `documentation/bugs/BUG-PREMIER-CLIC-DOCTRINE-2026-12-20.md`, référencé dans `documentation/bugs/INDEX.md`.
**Date du signalement :** 2026-12-20 — **Signalé par :** Vibe pendant C1-3b ; correction ordonnée par Ory dans C1-4.
**Version concernée :** 0.10.0 au moins — site et `.exe`.
**Statut :** **vérifié sur le site** (22/12 et 24/12/2026) ; `.exe` en recette.

> But : ne jamais passer directement du signalement au correctif. On **prouve la cause**, on corrige **juste cette cause**, puis on vérifie que **le symptôme d'origine** a disparu. Les trois parties se remplissent dans l'ordre.

---

## 1. Diagnostiquer

### 1.1 Symptôme (mots du diagnostic C1-3b)

> « Le premier clic sur une carte d'option Doctrine est avalé quand le bloc n'est pas encore “actif” ; le second clic fonctionne. »

Le symptôme concerne un aspect, un fragment ou une autre option de la Doctrine : aucune option n'est choisie au premier appui alors que le bloc est ouvert mais non actif.

### 1.2 Reproduction

1. Ouvrir le Build Analyzer avec une sous-classe et ses options Doctrine chargées.
2. Laisser le bloc Doctrine concerné dans son état initial, **non actif**.
3. Cliquer **une seule fois** sur une carte d'option non sélectionnée.
4. Observer la carte puis recommencer le clic une seconde fois.

**Résultat obtenu avant correctif :** le premier clic ne sélectionne pas l'option ; le second clic la sélectionne. **Résultat attendu :** un seul clic suffit, que le bloc soit actif ou non.
**Reproduit :** oui, avec le code d'avant C1-3b (stash appliqué pendant le diagnostic C1-3b). Le nouveau test UI C1-4 a aussi été **constaté rouge sur `4fe63da`** : **105/106 contrôles**, seul le critère 18 bis échouait, avec la précondition « bloc non actif » verte. Après correctif et suppression du contournement : **106/106 contrôles verts**.

### 1.3 Cause

- **Cause retenue :** `BlocGroupe` était déclaré **dans le corps de rendu** de `GrilleDoctrine` (`src/components/GrilleDoctrine.tsx`, autour de la ligne 578) et utilisé comme composant aux lignes 738 et 745. À chaque rendu, sa nouvelle identité React provoquait le **remontage complet des cartes**. Pendant le premier appui, `onPointerDownCapture` / `onFocusCapture={onActiver}` de `BlocRepliable` (ligne 70) activait le bloc ; le rendu qui suivait remontait les cartes entre `mousedown` et `mouseup`, si bien que l'événement `click` n'atteignait jamais le bouton.
- **Preuve :** reproduction avec le code d'avant C1-3b ; dès que le bloc était déjà actif, `setActif` ne changeait pas l'état, il n'y avait pas de remontage et les clics passaient. Le contournement temporaire du test C1-3b (clic neutre sur l'en-tête, puis clic sur la carte) confirme ce mécanisme. Le test C1-4 rouge/vert ci-dessus le confirme sur le code réel.
- **Hypothèses écartées :** ce n'est pas un calcul de score ou un problème de stockage ; ce n'est pas `InfobullePerk`, ajouté en C1-3b alors que le bug existait avant ; ce n'est pas l'activation au premier appui de `BlocRepliable`, qui est un comportement voulu et ne doit pas être modifié.

### 1.4 Périmètre du correctif

- Fichiers touchés : `src/components/GrilleDoctrine.tsx`, `tests/ui/infobulle-perk.py`, la présente fiche, `documentation/bugs/INDEX.md`, la spec C1 (§2.8 bis et critère 18 bis), le DEVLOG et le TODO de suivi.
- Ce qui n'a pas changé : `BlocRepliable`, `InfobullePerk`, les calculs de Doctrine, le stockage, les textes et le rendu des cartes à l'identique près.
- **Trivial au sens du README §5 ?** non → correctif livré dans la branche `draft-ergo-c1-4-finitions` et sa PR vers `draft-ergonomie`, avec la checklist complète.

## 2. Corriger

- [x] **Test qui reproduit le bug écrit d'abord**, et constaté **rouge** avant le correctif (écran : `tests/ui/infobulle-perk.py`, contrôle « bloc Doctrine non actif → UN SEUL clic sur une carte d'option → l'option est choisie ») — **105/106 sur `4fe63da`**, seul ce nouveau contrôle échouait.
- [x] Correctif limité à la cause prouvée : `BlocGroupe` est devenu la simple fonction de rendu `rendreBlocGroupe(groupe)`, appelée comme une fonction, avec la `key` sur l'élément racine ; aucun hook dans cette fonction.
- [x] Commentaire `FR : ⚠️ CORRIGÉ (20/12/2026, BUG-premier-clic-doctrine) - …` / `EN: …` ajouté dans le code.

Ce qui a été changé : les deux appels `<BlocGroupe … />` sont remplacés par des appels de fonction `{rendreBlocGroupe(groupe)}` ; la racine rendue porte `key={groupe.categorie}`. `BlocRepliable` et son activation au premier appui sont inchangés. Le clic neutre de contournement dans la partie J du test est supprimé.

## 3. Tester

- [x] Le test du §2 est maintenant **vert** : **106/106 contrôles** dans `tests/ui/infobulle-perk.py`.
- [x] Le **symptôme d'origine** (§1.1) ne se produit plus, en refaisant la reproduction du §1.2 sur une page fraîche dont le bloc est contrôlé non actif : **un seul clic sélectionne l'option**.
- [x] **Rendu initial inchangé mesuré** : bundles réels construits depuis `4fe63da` puis depuis le correctif, captures Playwright plein page à **1280 × 1400** comparées pixel par pixel → **aucune différence**, sans erreur JavaScript.
- [x] Batterie complète verte : en local `npx tsc -b` **0 erreur**, `npm run test:logique` **89/89 suites, 1801/1801 contrôles**, `npm run build` **OK** et tests UI touchés/non-régression verts ; **CI GitHub verte sur `da8f82a`**, deux contrôles sur push (`50607284281`) et pull_request (`50607316034`) — logique **89/89, 1801/1801**, `infobulle-perk` **106/106**, porte **47/47 séries, 1190/1190**, parcours **5/5, 43/43**.
- [x] Si le bug était visible par Ory : ligne ajoutée à l'A-TESTER 0.11.0 ; un seul clic suffit, constaté par Claude dans le Chrome d'Ory sur la préversion le 22/12/2026, puis recette du site close par Ory le 24/12/2026 (« Pour moi c'est bon »). Le `.exe` reste dans les cases gardées par Ory.

## 4. Traçabilité

- Commit / PR : `da8f82a` / **PR #126** (`draft-ergo-c1-4-finitions` vers `draft-ergonomie`).
- Entrée DEVLOG : « 20/12/2026 — CHANTIER : ergonomie lot C1, sous-lot C1-4 (finitions + bug du premier clic en Doctrine) ».
- Leçon à proposer pour l'annexe de la Constitution (Article XI) : **oui** — ne jamais déclarer un composant React dans le corps de rendu d'un autre composant lorsque son identité doit rester stable ; préférer une fonction de rendu ou un composant déclaré au niveau module.
