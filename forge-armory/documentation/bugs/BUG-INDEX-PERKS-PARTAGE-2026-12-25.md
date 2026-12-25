# BUG — index des perks partagé entre Inventaire et Collection (recherche incomplète en silence)

**Étape :** Bug fix (diagnostiquer → corriger → tester) — voir [`../methode/README.md`](../methode/README.md) §6.
**Fichier cible :** `documentation/bugs/BUG-INDEX-PERKS-PARTAGE-2026-12-25.md`, référencé dans `documentation/bugs/INDEX.md`.
**Date du signalement :** 2026-12-25 — **Signalé par :** Claude, en préparant C2-4b (relecture du code, branche `draft-ergonomie`).
**Version concernée :** 0.11.1 — site et `.exe` (présent depuis le lot 3, `5fe1e2f`, recherche par perks).
**Statut :** **corrigé** (25/12/2026) — recette sur la préversion laissée à Claude/Ory.

> But : ne jamais passer directement du signalement au correctif. On **prouve la cause**, on corrige **juste cette cause**, puis on vérifie que **le symptôme d'origine** a disparu.

---

## 1. Diagnostiquer

### 1.1 Symptôme

> « Si l'Inventaire passe en premier, la recherche par perk de la Collection ne trouve plus que des armes possédées, en silence. » (Claude, 25/12/2026)

### 1.2 Reproduction (test automatique, 25/12/2026)

1. `construireIndexPerksArmes(db, [5009], …)` puis `construireIndexPerksArmes(db, [5009, 5010], …)` sur une même base.
2. Observer l'index du second appel.

**Résultat obtenu :** le second appel rend **le même objet** que le premier (`i2 === i1`), `i2.armes[5010]` est absent, `correspondPerks(i2, 5010, ["canon x"], true)` vaut `false` — aucune relecture. **Résultat attendu :** le second appel complète l'index avec 5010. **Reproduit :** oui (6 contrôles rouges dans `index-perks-armes.test.ts`, batterie 94/95 suites — 2157/2163 contrôles, commit `032d55e`).

### 1.3 Cause

- **Cause retenue :** `src/lib/manifest/indexPerksArmes.ts`, `CACHE = new WeakMap<Database, Promise<IndexPerksArmes>>` — l'index est mis en cache **par base seulement** ; au deuxième appel, `if (existant) return existant;` rend l'index du premier appel **sans regarder `hashes`**.
- **Preuve :** `InventaireArmes.tsx` appelle `construireIndexPerksArmes(db, [...new Set(pieces.map((p) => p.itemHash))])` (armes possédées) ; `CollectionArmes.tsx` l'appelle avec tout le catalogue (`armes.map((a) => a.hash)`). Si l'Inventaire construit l'index en premier, la Collection récupère l'index des seules armes possédées : une perk portée par une arme non possédée ne sort plus dans la Collection, sans aucun message d'erreur. Test rouge `032d55e` (logique) et contrôle UI 11.1 rouge `0ce2f7b` (forge-inventaire 95/96 : après l'index de l'Inventaire, la Collection ne trouve pas « Fusil à traits améliorés » 5009 par « Trait 1a »).
- **Hypothèses écartées :** un filtre de la Collection qui exclurait les armes non possédées (non : sans index préalable de l'Inventaire, la Collection trouve 5009) ; un problème de suggestions (non : l'index lui-même manque l'arme).

### 1.4 Périmètre du correctif

- Fichiers à toucher : `src/lib/manifest/indexPerksArmes.ts` **uniquement** (dans `src/`), les tests (logique + UI), la fixture UI (`?inventaire` ajoute l'arme 5009, sans changer les instantanés), cette fiche, `bugs/INDEX.md`, DEVLOG, TACHES C2-4 bis.
- Ce qui ne doit pas changer : la forme de `IndexPerksArmes`, `correspondPerks`, `suggestionsPerks`, `hashesVersClesPerks`, `InventaireArmes.tsx`, `CollectionArmes.tsx`, `ExplorateurForge.tsx` ; le comportement « un échec n'est pas mis en cache ».
- **Trivial au sens du README §5 ?** non → branche `draft-ergo-c2-4bis-index-perks` + PR en brouillon vers `draft-ergonomie`.

## 2. Corriger

- [x] **Test qui reproduit le bug écrit d'abord**, constaté **rouge** : commit `032d55e` (logique, section « BUG-INDEX-PERKS-PARTAGE » — batterie 94/95 suites, 2157/2163 contrôles, les 6 nouveaux contrôles rouges, tout le reste vert) et commit `0ce2f7b` (UI, contrôle 11.1 dans `forge-inventaire.py` — **95/96**, 11.1 rouge : la Collection ne trouve pas 5009 ; fixture : arme 5009 ajoutée au faux Manifest sous `?inventaire` uniquement, instantanés non touchés).
- [x] Correctif limité à la cause prouvée : commit `4b840e6`, `indexPerksArmes.ts` seul dans `src/`.
- [x] Commentaire `FR : ⚠️ CORRIGÉ (25/12/2026, BUG-INDEX-PERKS-PARTAGE) - …` / `EN: …` au-dessus du cache et de la fonction.

Ce qui a été changé : le cache devient `WeakMap<Database, { promesse, lus: Set<number> }>`.

**Correction de relecture (Claude, PR #149)** : commit `9c4b2ba` — le chemin d'échec pouvait laisser une promesse rejetée en cache (A échoue, B lancé après hérite du rejet, le `catch` remettait la promesse rejetée de A). L'entrée garde désormais le **dernier index valide** (`dernierValide`) ; chaque complément est bâti sur `precedent.catch(() => dernierValide)` ; en cas d'échec, `promesse` est remis sur le dernier index valide, jamais sur un rejet. Tests rouge `f7638e4` (échec isolé + A échoue/B lancé après) puis vert avec le correctif. Un appel dont tous les hashes sont déjà lus rend la promesse en cours (même objet, aucune relecture — le test « MIS EN CACHE » existant reste vert sans modification). Sinon, l'appel s'enchaîne sur la promesse en cours, recalcule les manquants **à l'exécution**, ne lit que ceux-là par morceaux (`onProgression` compte les manquants lus), fusionne armes et perks (dédoublonnées par clé, tri `localeCompare(…, "fr")`) dans un **nouvel objet** qui devient la valeur du cache. En cas d'échec, le cache revient à l'index valide d'avant (ou est supprimé s'il n'y en avait pas) et la promesse de l'appel échoue.

## 3. Tester

- [x] Le test du §2 est maintenant **vert** : logique **95/95 suites, 2163/2163 contrôles** (section BUG-INDEX-PERKS-PARTAGE 20/20 dans `index-perks-armes`), `forge-inventaire` **96/96** (11.1 vert : la Collection trouve 5009 après l'index de l'Inventaire), `forge` 89/89, `recherches-reference` 17/17 (**instantanés inchangés, `REGENERER_INSTANTANES` non utilisé**), `parcours-perks` 7/7. `npx tsc -b` 0 erreur, `npm run build` OK.
- [x] Le **symptôme d'origine** (§1.1) ne se produit plus : contrôle UI 11.1 vert avec le correctif, rouge sans (constaté sur `0ce2f7b`).
- [ ] **Reproduction en recette** sur la préversion (Claude/Ory) : Inventaire avec une étiquette `perk:` d'abord, puis Collection cherchant une perk d'une arme non possédée → l'arme doit apparaître.

## 4. Traçabilité

- Commit / PR : test rouge logique `032d55e`, test rouge UI + fixture `0ce2f7b`, correctif `4b840e6` ; PR en brouillon vers `draft-ergonomie`, branche `draft-ergo-c2-4bis-index-perks`.
- Entrée DEVLOG : 25/12/2026 — CORRECTIF (lot C2, C2-4 bis).
- Note : la fiche n'existait pas encore sur `draft-ergonomie` au démarrage du chantier (seulement citée dans le §3.0 de la spec C2) ; elle a été créée ici au modèle, §1 rempli d'après le diagnostic de Claude.
