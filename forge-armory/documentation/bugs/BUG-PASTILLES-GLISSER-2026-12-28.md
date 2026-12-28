# BUG — pastilles de priorité de l'optimiseur : le glisser-déposer à la souris ne change pas l'ordre

**Étape :** Bug fix (diagnostiquer → corriger → tester) — voir [`../methode/README.md`](../methode/README.md) §6.
**Fichier cible :** `documentation/bugs/BUG-PASTILLES-GLISSER-2026-12-28.md`, référencé dans `documentation/bugs/INDEX.md`.
**Date du signalement :** 2026-12-28 — **Signalé par :** Ory, recette 0.12.0 (préversion, Chrome sous Windows).
**Version concernée :** 0.12.0 (`draft-ergonomie`, introduit par C2-9b2, PR #161) — site et `.exe`.
**Statut :** **corrigé** (28/12/2026, C2-12)

---

## 1. Diagnostiquer

### 1.1 Symptôme

> « Pastilles : le glissé-déposé ne fonctionne pas. » (Ory, 28/12/2026)

### 1.2 Reproduction

1. Ouvrir l'optimiseur, mode « Atteindre des minimums », puis poser trois minimums (exemple : Arme, Classe, Santé). Les pastilles 1, 2 et 3 apparaissent.
2. À la souris, faire glisser une pastille vers une autre stat.

**Résultat obtenu :** l'ordre de la ligne « Ordre de priorité : … » ne change pas. **Résultat attendu :** la pastille prend la place visée.
**Reproduit :**
- oui par Ory, en lâchant la pastille sur la carte d'une autre stat ;
- non par Claude : le navigateur piloté par son outil ne sait pas faire un vrai glisser-déposer HTML ;
- non par le contrôle automatique actuel : `optimiseur-ecran.py`, « C2-9b2 GLISSER-DÉPOSER », lâche la pastille **exactement au centre de l'autre pastille** (Playwright `drag_to`) et passe.

### 1.3 Cause

- **Cause retenue : la zone de dépôt est minuscule.** Dans `src/components/OptimiseurArmures.tsx`, `onDragOver` et `onDrop` ne sont posés **que sur les pastilles** : des boutons ronds de 22 × 22 px, sur des cartes éloignées, à 830 px l'une de l'autre sur le compte d'Ory à 1 150 px.
  - Un dépôt sur la carte, le nom de la stat ou le chiffre est ignoré : le navigateur montre un curseur « interdit ».
  - Rien ne s'éclaire pendant le survol, donc on ne voit pas où lâcher.
- **Preuve :**
  - le code montre que seule la pastille a les gestionnaires de dépôt ;
  - le test qui lâche au centre exact de la pastille passe : le glisser lui-même marche dans Chromium ;
  - Ory n'a pas visé la pastille au pixel près, et aucun repère ne l'y invitait.
- **Hypothèse écartée :** « Chrome refuse de faire glisser un `<button draggable>` ». Le contrôle Playwright passe dans Chromium, avec les vrais événements de glisser-déposer.
- **Confirmé par Ory** (28/12/2026) : « j'avais lâché sur une autre carte. Pour échanger entre deux pastilles, ça fonctionne ! ». Le test rouge doit le montrer : un dépôt **sur la carte** visée, hors de la pastille, ne change pas l'ordre sur `draft-ergonomie` avant le correctif.

### 1.4 Périmètre du correctif

- **Fichiers :** `src/components/OptimiseurArmures.tsx`, `tests/ui/optimiseur-ecran.py`, cette fiche, `bugs/INDEX.md`, DEVLOG.
- **Ce qui ne doit pas changer :** `prioritesOptimiseur.ts`, les flèches ← →, la ligne « Ordre de priorité », le moteur.
- **Trivial ?** Non : sous-lot C2-12, branche `draft-ergo-c2-12-optimiseur-finitions`.

## 2. Corriger

- [x] Test rouge : glisser la pastille Grenade **sur la carte** Santé, à un point de la carte hors de la pastille → l'ordre change (rouge avant : contrôles 12.1/12.2 rouges sur `origin/draft-ergonomie`, 83/89)
- [x] Carte entière comme zone de dépôt, contour cyan `#8ff3ff` pendant le survol (`data-cible-depot` + bordure calculée `rgb(143, 243, 255)`)
- [x] Commentaire `FR : ⚠️ CORRIGÉ (28/12/2026, BUG-PASTILLES-GLISSER, C2-12) - …` / `EN: …`

**Ce qui a été changé** (`src/components/OptimiseurArmures.tsx`, mode « minimums ») : toute la carte `div[data-objectif={k}]` d'une stat qui a un minimum reçoit `onDragEnter`/`onDragOver`/`onDragLeave`/`onDrop` (dépôt → `placerPriorite(ordre, source, k)` + `setResultat(null)`) ; pendant le survol, `data-cible-depot=""` et une bordure cyan `#8ff3ff` (effacées au `dragleave` sortant, au `drop` et au `dragend`) ; une carte SANS minimum n'a aucun gestionnaire. La pastille garde ses gestionnaires avec `stopPropagation` (le dépôt sur la pastille n'est pas traité deux fois). `onDragEnter` est nécessaire car Chromium ne tire `dragover` qu'à intervalles : sans lui, le survol restait sans retour visuel. La carte source du glisser n'est pas mise en évidence.

## 3. Tester

- [x] Test vert (`optimiseur-ecran.py` 89/89, dont 12.1/12.2/12.3) ; le contrôle existant « C2-9b2 GLISSER-DÉPOSER » (dépôt sur la pastille) reste vert
- [ ] Recette d'Ory : glisser à la souris sur la préversion
- [x] Batterie complète verte (`npm run test:logique` 101/101 suites, 2364/2364 contrôles ; `page-optimiseur` 25/25 ; `npx tsc -b` 0 erreur ; `npm run build` OK), CI verte

## 4. Traçabilité

- Commit / PR : branche `draft-ergo-c2-12-optimiseur-finitions`, PR en brouillon vers `draft-ergonomie` (C2-12)
- Entrée DEVLOG : 28/12/2026 — RECETTE 0.12.0 : décisions de finition (C2-11 à C2-13)
- Leçon à proposer (Article XI) : un test de glisser-déposer doit aussi lâcher **à côté** de la cible exacte, là où une personne lâcherait.
