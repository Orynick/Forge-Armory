# BUG — armes façonnées absentes en silence d'une recherche par perk (Forge › Inventaire › Armes)

**Étape :** Bug fix (diagnostiquer → corriger → tester) — voir [`../methode/README.md`](../methode/README.md) §6.
**Fichier cible :** `documentation/bugs/BUG-PERKS-FACONNEES-INVENTAIRE-2026-12-28.md`, référencé dans `documentation/bugs/INDEX.md`.
**Date du signalement :** 2026-12-28 — **Signalé par :** Claude, pendant le relevé R1 à R20 de la recette 0.12.0 (préversion, compte d'Ory).
**Version concernée :** 0.12.0 (`draft-ergonomie` = `a189915`) — site et `.exe` (même code React). Introduit par C2-4a (PR #147) pour `perk:` ; le mot libre qui trouve une arme par ses perks est nouveau en 0.12.0 (différence (b)).
**Statut :** **corrigé** (28/12/2026)

> But : ne jamais passer directement du signalement au correctif. On **prouve la cause**, on corrige **juste cette cause**, puis on vérifie que **le symptôme d'origine** a disparu.

---

## 1. Diagnostiquer

### 1.1 Symptôme

> « Le bloc compact annonce « Voir les 20 résultats dans la Forge → » ; la Forge en montre 17 : Amour de Brya, Chemin retracé et L'autre moitié manquent. » (Claude, recette du 28/12/2026)

Aucun message n'indique qu'une partie des armes n'est pas encore examinée : le résultat est faux sans le dire.

### 1.2 Reproduction (préversion `v0.12.0.ergonomie`, compte Orygamer#4497, 28/12/2026)

| Étape | Attendu | Obtenu |
|---|---|---|
| Build Analyzer › « Trouver un objet » › Inventaire › Armes, `perk:Frénésie` | 20 (R14) | « Voir les 20 résultats dans la Forge → » ✓ |
| Clic sur ce lien | Forge › Inventaire › Armes, 20 armes | **17 armes** |
| Forge › Inventaire › Armes (Forge rouverte), mot libre « frénésie » tapé au clavier | 20 (le mot libre cherche aussi les noms des perks) | **17 armes**, les trois mêmes absentes |
| Forge › Inventaire › Armes, taper `perk:Fr` puis choisir « Frénésie » dans les suggestions | 20 | **20** ✓ |

Les trois armes absentes sont **façonnées**. **Reproduit :** oui, trois fois.

### 1.3 Cause

- **Cause retenue :** dans Forge › Inventaire › Armes, l'index des perks possibles n'est construit **que** depuis les suggestions de l'explorateur : `src/components/ExplorateurForge.tsx`, fonction `suggestions`, `if (debut.length >= 2) props.onIndexPerksDemande?.();` (seul appel ; `InventaireArmes.tsx` passe `onIndexPerksDemande={demarrerIndex}`). Or, pour une arme **façonnée**, `src/lib/forge/useExplorationInventaireArmes.ts` (`contexte.perksDe`, `contexte.correspondPerks`) lit les perks **possibles** même en mode « Tirées sur l'exemplaire » (`reglagesPerks === "possibles" || a.faconnee`) et rend `null` tant que l'index n'existe pas. Avec `null`, `src/lib/forge/explorateurArmes.ts` fait échouer l'arme sur `perk:` (« index pas prêt (null) → l'arme ne passe pas ») et ne cherche les mots libres que dans le nom, le type et l'archétype (« perks inconnues (null) → nom/type/archétype seulement »).
- **Preuve :**
  - les trois armes absentes sont exactement les armes façonnées qui ont « Frénésie » parmi leurs perks possibles ;
  - le même `perk:Frénésie` passé par les suggestions (index construit) donne 20 ;
  - une étiquette arrivée toute faite (lien du bloc compact, demande `demandeRecherche`) ou un mot libre ne passe jamais par `suggestions(cle === "perk")` ;
  - la Forge est démontée quand on la quitte, et son index avec elle : chaque retour repart sans index.
- **Comparaison :** les trois autres écrans démarrent l'index **dès que le texte n'est pas vide**. Ce sont `CollectionArmes.tsx` (`useEffect(() => { if (texte.trim() !== "" && db && armes && !indexRecherche && !indexEnCours) demarrerIndex(); }, …)`), `Souhaits.tsx` et `ExplorateurCompact.tsx` (l. 108). D'où « 20 » dans le bloc compact et « 17 » dans la Forge pour la même recherche. En 0.11.1, l'index de l'Inventaire démarrait dès la saisie dans le champ des perks (≥ 2 lettres) ou au focus de ce champ.
- **Hypothèses écartées :**
  - le filtre « Façonnée » : il est resté sur « Toutes » ;
  - la base anglaise : le résultat est le même avec ou sans elle ;
  - le bug de l'index partagé (BUG-INDEX-PERKS-PARTAGE) : il est corrigé, R6 donne 91, et il touchait la Collection, pas l'Inventaire.

### 1.4 Périmètre du correctif

- **Fichiers à toucher :**
  - `src/components/InventaireArmes.tsx` **seul** dans `src/` : démarrer l'index dès que le texte n'est pas vide, comme `CollectionArmes.tsx`, en gardant l'appel depuis les suggestions ;
  - les tests (`tests/ui/forge-inventaire.py`, et `tests/ui/entree-forge.tsx` si besoin pour passer une demande « Voir dans la Forge ») ;
  - cette fiche, `bugs/INDEX.md`, DEVLOG.
- **Ce qui ne doit pas changer :**
  - les règles de recherche (`explorateurArmes.ts`, `requete.ts`) ;
  - le hook `useExplorationInventaireArmes.ts` ;
  - `ExplorateurForge.tsx`, `ExplorateurCompact.tsx`, `CollectionArmes.tsx`, `Souhaits.tsx`, `indexPerksArmes.ts` ;
  - les instantanés de `recherches-reference` (R11 à R14 inchangés).
- **Trivial au sens du README §5 ?** Non : correctif dans le lot en cours. Branche `draft-ergo-c2-4ter-perks-faconnees`, PR en brouillon vers `draft-ergonomie`.

## 2. Corriger

- [x] **Test qui reproduit le bug écrit d'abord**, constaté **rouge** sur `e8e5fd3` (branche `draft-ergo-c2-4ter-perks-faconnees`) : `tests/ui/forge-inventaire.py`, section 12 (12.1 mot libre rempli d'un coup, 12.2 étiquette `perk:` remplie d'un coup, 12.3 étiquette arrivée par `?demande=` sans saisie) — **12.1, 12.2, 12.3 rouges, série 97/100** ; 12.4 (non-régression) vert. Commit `22cc845`.
- [x] Correctif limité à la cause prouvée : `src/components/InventaireArmes.tsx` **seul** dans `src/` — `useEffect` démarrant `demarrerIndex()` dès que `texte.trim() !== ""` (comme `CollectionArmes.tsx`), `pieces` dans les dépendances pour le cas « inventaire arrivé après le texte » ; l'appel depuis les suggestions est conservé. Commit `98e2086`. **Ce qui a été changé :** +5 lignes dans `InventaireArmes.tsx` (l'effet et son commentaire) ; rien d'autre dans `src/`. Note : le test utilise « Rainurage polygonal » (7211, possible non tirée, présente dans l'index) et non « Canon lisse » (7213, pool 8211 uniquement — l'index ne retient que la première source non vide de chaque prise).
- [x] Commentaire `FR : ⚠️ CORRIGÉ (28/12/2026, BUG-PERKS-FACONNEES-INVENTAIRE, C2-4 ter) - …` / `EN: …`

## 3. Tester

- [x] Le test du §2 est **vert** : `forge-inventaire` **100/100** après le correctif (12.1–12.4 verts).
- [ ] Le **symptôme d'origine** ne se produit plus : recette sur la préversion (Claude), lien « Voir les 20 résultats dans la Forge → » = 20 armes ; « frénésie » tapé = 20 — **à faire par Claude**
- [x] Batterie complète verte : `npx tsc -b` 0 · `npm run test:logique` 101/101 suites, 2364/2364 contrôles · `npm run build` OK · CI verte (PR #163)
- [ ] Case ajoutée à l'A-TESTER-0.12.0 — **à faire par Claude**

## 4. Traçabilité

- Commit / PR : test rouge `22cc845` · correctif `98e2086` · **PR #163** (brouillon vers `draft-ergonomie`, branche `draft-ergo-c2-4ter-perks-faconnees`)
- Entrée DEVLOG : 28/12/2026 — CORRECTIF (lot C2, C2-4 ter) : armes façonnées dans une recherche par perk (BUG-PERKS-FACONNEES-INVENTAIRE)
