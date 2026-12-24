# BUG — la molette au-dessus d'une bulle de perk fait défiler la page derrière la fenêtre

**Étape :** Bug fix (diagnostiquer → corriger → tester) — voir [`../methode/README.md`](../methode/README.md) §6. Sous-lot **C2-2 bis** de la spec [`SPEC-ERGONOMIE-LOT-C2-2026-12-24.md`](../specs/SPEC-ERGONOMIE-LOT-C2-2026-12-24.md) (§2.2 bis).
**Fichier cible :** `documentation/bugs/BUG-MOLETTE-BULLE-2026-12-24.md`, référencé dans `documentation/bugs/INDEX.md`.
**Date du signalement :** 2026-12-22 — **Signalé par :** Ory, pendant la recette du lot C1 (noté dans la TODO §0).
**Version concernée :** 0.11.0 et suivantes, site et `.exe` (même code React). Reproduit sur la préversion `0.12.0-provisoire` (`draft-ergonomie` = `cc5eda4`).
**Statut :** **diagnostiqué** (24/12/2026, Claude).

> But : ne jamais passer directement du signalement au correctif. On **prouve la cause**, on corrige **juste cette cause**, puis on vérifie que **le symptôme d'origine** a disparu.

---

## 1. Diagnostiquer

### 1.1 Symptôme (TODO §0, recette C1)

> Molette au-dessus d'une bulle de perk : elle fait défiler la page derrière la fenêtre Détails au lieu de la fenêtre.

### 1.2 Reproduction (Claude, préversion `0.12.0-provisoire`, Chrome 1150 × 730, 24/12/2026)

1. Build Analyzer, non connecté, Mon Build chargé (arme cinétique « Le Sommet »). Page défilée jusqu'à l'arme : `scrollY = 1056`.
2. « Détails » sur l'arme : la fenêtre s'ouvre (`[data-fenetre-details] [role=dialog]`, `overflow-y: auto`, 674 px visibles sur 1 146 px de contenu, `scrollTop = 0`).
3. Survol du perk « Tir volatil » (colonne 2) : la bulle s'ouvre au-dessus (`#infobulle-perk-globale`, 232 px de haut).
4. **Molette vers le bas, 3 crans, au-dessus de la bulle** → `scrollY` passe de **1056 à 1356** (la page derrière a défilé de 300 px), `scrollTop` de la fenêtre reste à **0**.

**Témoins :**
- molette 3 crans **dans la fenêtre**, hors de la bulle → la fenêtre défile (`scrollTop` 0 → 300), la page ne bouge pas (`scrollY` reste 1356) : **correct** ;
- molette 3 crans **sur le fond sombre**, à côté de la fenêtre → la page derrière défile (`scrollY` 1356 → 1656), la fenêtre ne bouge pas : **même défaut**, hors bulle.

**Résultat obtenu :** la page derrière la fenêtre défile. **Résultat attendu (spec §2.2 bis) :** au-dessus d'une bulle ouverte dans une fenêtre Détails, la molette fait défiler la fenêtre (ou la bulle si elle déborde), jamais la page derrière.
**Reproduit :** oui.

### 1.3 Cause

- **Cause retenue :** la bulle n'est **pas dans la fenêtre**. `InfobulleGlobale.tsx` la rend par `createPortal(…, document.body)` (l. ≈ 311), en `position: fixed`. Sa chaîne de parents est `DIV#infobulle-perk-globale → BODY → HTML` : la fenêtre Détails n'en fait pas partie. Le navigateur fait défiler le premier parent qui peut défiler, c'est-à-dire **la page** (`html`/`body` en `overflow: visible`). Il ne remonte jamais jusqu'à la fenêtre.
- **Même cause, fond sombre :** le fond de la fenêtre Détails (`[data-fenetre-details]`, `position: fixed; inset: 0`, `FenetreDetailsPiece.tsx` l. ≈ 177) ne défile pas lui-même. La molette passe donc aussi à la page. **Rien ne bloque le défilement de la page pendant qu'une fenêtre est ouverte.**
- **Preuve :** les mesures du §1.2 (`scrollY` +300 au-dessus de la bulle et au-dessus du fond, `scrollTop` +300 seulement dans la fenêtre), et la chaîne de parents relevée sur la bulle ouverte.
- **Hypothèses écartées :** le défaut ne vient pas de la fenêtre, qui défile bien quand la molette est sur elle (`overflow-y: auto`), ni d'un gestionnaire de molette : aucun `wheel` ni `onWheel` dans `src/components`. La bulle ne capte pas la molette pour elle-même : elle a `overflow: visible`, donc rien à défiler en elle.
- **Défaut voisin trouvé pendant la reproduction (même composant) :** une bulle longue dépasse l'écran sans pouvoir défiler. « Explosifs secondaires » (texte Bungie et deux blocs Clarity) mesure **738 px** pour un écran de **730 px** : son bas (lien « signaler une erreur sur leur Discord ») est coupé et inaccessible, car la bulle n'a ni hauteur maximale ni défilement. La spec §2.2 bis prévoit déjà « ou la bulle si elle déborde ».

### 1.4 Périmètre du correctif

- **Fichiers à toucher :**
  - `src/components/InfobulleGlobale.tsx` : la bulle ne dépasse pas l'écran et défile elle-même si elle déborde ; sinon, elle renvoie la molette à la zone qui défile autour de son déclencheur, c'est-à-dire la fenêtre ;
  - le style de la bulle (`src/index.css`, règle `.fa-encart.fa-infobulle`, l. ≈ 417) ;
  - le blocage de la page pendant qu'une fenêtre est ouverte (`useDialogueClavier.ts`, qui tient déjà la pile des fenêtres ouvertes) — **décision d'Ory du 24/12/2026** : « Oui, page bloquée » (fond sombre compris) ;
  - un test d'interface, ajouté à la série `infobulle-perk` ;
  - le DEVLOG, `bugs/INDEX.md` et cette fiche.
- **Ce qui ne doit pas changer :**
  - le portail de la bulle vers `document.body` et son `z-index` : la bulle reste au-dessus des fenêtres et des titres de blocs (C1-9) ;
  - l'ouverture et la fermeture de la bulle au survol et au toucher, et Échap ;
  - le défilement normal de la fenêtre ;
  - les bulles hors fenêtre (Mon Build, Forge) : la molette y fait défiler la page, comme aujourd'hui.
- **Décisions d'Ory du 24/12/2026** : (1) tant qu'une fenêtre est ouverte, la page derrière ne défile plus, que la molette soit sur la bulle ou sur le fond sombre ; (2) la bulle longue est corrigée dans le même sous-lot : elle ne dépasse jamais l'écran et défile elle-même.
- **Trivial au sens du README §5 ?** non (comportement d'interface validé) → branche `draft-ergo-c2-2b-molette-bulle`, PR vers `draft-ergonomie`.

## 2. Corriger

- [ ] **Test qui reproduit le bug écrit d'abord**, et constaté **rouge** avant le correctif (`tests/ui/`).
- [ ] Correctif limité à la cause prouvée : commit `…`.
- [ ] Commentaire `FR : ⚠️ CORRIGÉ (JJ/MM/AAAA, BUG-MOLETTE-BULLE) - …` / `EN: …` dans le code.

## 3. Tester

- [ ] Le test du §2 est maintenant **vert**.
- [ ] Le **symptôme d'origine** (§1.1) ne se produit plus dans la reproduction du §1.2.
- [ ] Batterie complète verte.
- [ ] Ligne ajoutée à l'A-TESTER 0.12.0.

## 4. Traçabilité

- Commit / PR : …
- Entrée DEVLOG : …
- Leçon proposée pour l'annexe de la Constitution : « Un élément rendu hors de son conteneur (portail) sort aussi de la chaîne de défilement : la molette au-dessus de lui fait défiler la page, pas son conteneur. Toute sortie d'un élément de son conteneur se vérifie à la molette comme au changement de vue. »
