# BUG — BUG-POLICE-BLOCS-SCORE

**Étape :** Bug fix (diagnostiquer → corriger → tester) — voir [`../README.md`](../README.md) §6.
**Fichier cible :** `documentation/bugs/BUG-POLICE-BLOCS-SCORE-2026-12-29.md`, référencé dans `documentation/bugs/INDEX.md`.
**Date du signalement :** 29/12/2026 — **Signalé par :** Ory (préversion 0.12.0, compte connecté), mesures de Claude
**Version concernée :** `draft-ergonomie` après la fusion de la PR #166 (C2-13) — non livrée sur `main`
**Statut :** corrigé

---

## 1. Diagnostiquer

### 1.1 Symptôme (mots d'Ory, tels quels)

> « la police d'écriture dans les blocs du scoring »

Mesuré sur la préversion, bloc « 4. Effets du Build » déplié :
- lignes des listes en **16 px** au lieu de **0,85 rem (13,6 px)** ;
- couleur `rgb(207, 213, 222)` au lieu de `var(--fa-texte-2)` ;
- retrait des listes de **40 px** au lieu de 1,1 rem ;
- sous-listes en **ronds (`circle`)** au lieu des **tirets « – »** (demande d'Ory écrite dans `index.css`).

Le texte est plus gros et plus serré qu'avant C2-13, et que dans les autres blocs (Doctrine, Mon Build : 12,8 px).

### 1.2 Reproduction

1. Préversion 0.12.0 (branche `draft-ergonomie` post-PR #166), compte d'Ory connecté.
2. Build Analyzer → déplier un bloc du score (ex. « 4. Effets du Build »).
3. Inspecter une `li` de la liste : `font-size: 16px`, `color: rgb(207, 213, 222)`, `ul` `padding-left: 40px`, sous-listes `list-style-type: circle`.

**Résultat obtenu :** valeurs navigateur par défaut (ci-dessus). — **Résultat attendu :** `font-size: 13.6px`, `color: var(--fa-texte-2)`, `padding-left: 17.6px`, sous-listes en « – » avec `padding-left: 20.8px`.
**Reproduit :** oui (mesures Claude + contrôle UI 13.11 rouge sur `ebcb8a3`).

### 1.3 Cause

- **Cause retenue :** C2-13 (PR #166) a retiré `className="pilier-carte"` de `PilierCarte.tsx` et `BlocContexte.tsx` pour enlever le cadre arrondi. Or le style des listes des cartes du score est porté par `.pilier-carte ul` / `.pilier-carte ul ul` dans `src/index.css` (lignes 51 et 61) : sans la classe, le contenu (`DetailPilier` : `ul`/`li`) retombe sur les valeurs par défaut du navigateur.
- **Preuve :** `grep "\.pilier-carte" src/**/*.css` montre que seules les règles `ul`/`ul ul` (plus le cadre `h3`/bordure de la carte elle-même) dépendaient de la classe ; contrôle `blocs-score` 13.11 rouge sur `ebcb8a3` (fontSize 16px au lieu de 13.6px), vert après le correctif.
- **Hypothèses écartées :** régression de la charte ou de `--fa-texte-2` — non, les autres blocs (Doctrine, Mon Build) gardent 12,8 px ; seule la classe manquante explique le retour aux défauts navigateur.

### 1.4 Périmètre du correctif

- Fichiers à toucher : `src/components/PilierCarte.tsx`, `src/components/BlocContexte.tsx`, `src/index.css` (et tests/docs).
- Ce qui ne doit pas changer : le cadre à équerres (pas de `border`/`padding` rajoutés), `.pilier-carte` inchangé pour les autres vues (Forge, Legendarium, Carrière…), le score (Article I), le panneau Score.
- **Trivial au sens du README §5 ?** non → branche `draft-ergo-c2-13bis-police-score` + PR.

## 2. Corriger

- [x] **Test qui reproduit le bug écrit d'abord**, constaté **rouge** avant le correctif : `tests/ui/blocs-score.py` contrôle 13.11 — rouge sur `origin/draft-ergonomie` (`ebcb8a3`) : 21/22, 13.11 en rouge (16 px / couleur par défaut / 40 px) ; vert après : 22/22.
- [x] Correctif limité à la cause prouvée : classe `pilier-contenu` ajoutée aux `div` `data-pilier` / `data-bloc-contexte` ; les deux règles `ul`/`ul ul` de `index.css` étendues à `.pilier-contenu` **sans changer** `.pilier-carte`.
- [x] Commentaires `FR : ⚠️ CORRIGÉ (29/12/2026, BUG-POLICE-BLOCS-SCORE, C2-13 bis) - …` / `EN: …` dans le code.

Ce qui a été changé : `PilierCarte.tsx` et `BlocContexte.tsx` gagnent `className="pilier-contenu"` sur la div d'ancre ; `index.css` : `.pilier-carte ul, .pilier-contenu ul { … }` et `.pilier-carte ul ul, .pilier-contenu ul ul { … }` (mêmes valeurs). Rien d'autre : pas de cadre, pas de `border`, pas de `padding` sur `.pilier-contenu`. Aucun autre élément du contenu ne dépendait de `.pilier-carte` (grep : seulement le cadre/h3 de la carte et les deux règles de listes).

## 3. Tester

- [x] Le test du §2 est maintenant **vert** : 13.11 vert (13.6px, couleur `--fa-texte-2`, 17.6px ; le faux build n'a pas de sous-liste `ul ul` dans le pilier 4 déplié — dit dans la PR, contrôle du 1er niveau seulement).
- [x] Le **symptôme d'origine** ne se produit plus : captures avant/après du bloc « 4. Effets du Build » déplié (`captures`, dossier `pr-NNN/`).
- [x] Batterie complète verte : `npx tsc -b` 0 · `npm run test:logique` 101/101, 2364/2364 · `npm run build` OK · UI : `blocs-score` 22/22, `panneau-resultat` 51/51, `repli` 25/25, `badge-verbe-simule` 9/9 · CI verte.
- [ ] Retour d'Ory sur la préversion (A-TESTER) — en attente.

## 4. Traçabilité

- Commit / PR : branche `draft-ergo-c2-13bis-police-score`, PR en brouillon vers `draft-ergonomie` (C2-13 bis).
- Entrée DEVLOG : 29/12/2026 — CORRECTIF (lot C2, C2-13 bis) : texte des blocs du score (BUG-POLICE-BLOCS-SCORE).
- Leçon pour l'annexe de la Constitution (Article XI) : oui — quand on retire une classe de style d'un composant, faire d'abord `grep` des règles CSS qui en dépendent (ici `.pilier-carte ul`) pour ne pas perdre la typographie du contenu.
