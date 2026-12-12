# BUG — <slug du bug>

**Étape :** Bug fix (diagnostiquer → corriger → tester) — voir [`../README.md`](../README.md) §6.
**Fichier cible :** `documentation/bugs/BUG-<SLUG>-<AAAA-MM-JJ>.md`, référencé dans `documentation/bugs/INDEX.md`.
**Date du signalement :** AAAA-MM-JJ — **Signalé par :** Ory / test automatique / autre
**Version concernée :** X.Y.Z — site / `.exe` / téléphone (préciser)
**Statut :** diagnostiqué → corrigé → **vérifié** (ou : non reproduit / pas un bug)

> But : ne jamais passer directement du signalement au correctif. On **prouve la cause**, on corrige **juste cette cause**, puis on vérifie que **le symptôme d'origine** a disparu. Les trois parties se remplissent dans l'ordre.

---

## 1. Diagnostiquer

### 1.1 Symptôme (mots d'Ory ou du test, tels quels)

> « ... »

Capture, message d'erreur exact, code de défaut affiché le cas échéant.

### 1.2 Reproduction

1. ...
2. ...

**Résultat obtenu :** ... — **Résultat attendu :** ...
**Reproduit :** oui / non (si non : ce qui a été essayé, et question posée à Ory)

### 1.3 Cause

- **Cause retenue :** ... (fichier, fonction, ligne)
- **Preuve :** pourquoi c'est bien la cause (trace, valeur observée, test qui échoue, commit qui l'a introduite)
- **Hypothèses écartées :** ... et pourquoi

### 1.4 Périmètre du correctif

- Fichiers à toucher : ...
- Ce qui ne doit pas changer : ...
- **Trivial au sens du README §5 ?** oui → push direct sur `main` avec [`CHECKLIST-correctif-mineur.md`](CHECKLIST-correctif-mineur.md) / non → branche `draft-bug-<slug>` + PR + [`CHECKLIST-livraison.md`](CHECKLIST-livraison.md)

## 2. Corriger

- [ ] **Test qui reproduit le bug écrit d'abord**, et constaté **rouge** avant le correctif (logique : `tests/logique/` ; écran : `tests/ui/`) — si impossible, dire pourquoi
- [ ] Correctif limité à la cause prouvée (pas de « tant qu'on y est »)
- [ ] Commentaire `FR : ⚠️ CORRIGÉ (JJ/MM/AAAA, BUG-<slug>) - …` / `EN: …` dans le code

Ce qui a été changé : ...

## 3. Tester

- [ ] Le test du §2 est maintenant **vert**
- [ ] Le **symptôme d'origine** (§1.1) ne se produit plus, en refaisant la reproduction du §1.2
- [ ] Batterie complète verte : `npx tsc -b` 0 · `npm run test:logique` N/N · `npm run build` OK · CI verte
- [ ] Si le bug était visible par Ory : ligne ajoutée à l'A-TESTER, puis son retour (« OK » / chiffré) consigné

## 4. Traçabilité

- Commit / PR : ...
- Entrée DEVLOG : date et titre
- Leçon à proposer pour l'annexe de la Constitution (Article XI) : oui / non — laquelle
