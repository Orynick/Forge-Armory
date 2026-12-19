# CONVERGENCE — NETLIFY-TAGS

**Étape :** Converge (bilan après codage) \u2014 voir [`../methode/README.md`](../methode/README.md) §2, étape 10 (PR ouverte avant la mise en service du 19/12/2026 : au moins Converge, cf. README de la méthode §7).
**Fichier cible :** `documentation/specs/CONVERGENCE-NETLIFY-TAGS.md` \u2014 un seul fichier par chantier, **un tour par passage**, le plus récent en haut.
**Fait par :** **Converge par Claude** (relecture du code réel), **le codeur étant Vibe**.

> But : comparer ce qui a **réellement** été codé à ce que la spec, le plan, les tâches et la Constitution demandent — en lisant le code de la branche, jamais le seul résumé du codeur. Tout ce qui manque devient une tâche ajoutée. On recommence **coder → converger** jusqu'au verdict **« Convergé »**. Ory ne teste le draft qu'après ce verdict.

---

## Tour n° 1 — 2026-12-19

**Branche / PR :** `draft-netlify-tags` / #111 — **Commit relu :** `27eab61`

### 1. Critères d'acceptation (spec §5)

| Critère (spec §5) | État | Preuve (fichier, ligne / test) | Écart |
|---|---|---|---|
| `netlify.toml` : `[build] ignore = "exit 0"` | Couvert | `netlify.toml`, directive `[build] ignore` (commentaire : exit 0 = ANNULÉ, règle docs.netlify.com « Ignore builds ») | aucun |
| Contextes économes (branch-deploy / deploy-preview neutralisés) conservés | Couvert | `netlify.toml`, blocs `[context.branch-deploy]` / `[context.deploy-preview]` | aucun |
| `release.yml` : étape hook en DERNIÈRE position (après l'upload), `env:` pour le secret, sortie propre sans lui | Couvert | `.github/workflows/release.yml`, étape « Netlify — publier le site de la version (build hook) » après « gh release upload » ; `env: BUILD_HOOK_NETLIFY` ; `if [ -z "$BUILD_HOOK_NETLIFY" ]… exit 0` | aucun |
| `deploy-netlify-release.yml` : `workflow_dispatch` uniquement, aucun `release:` ni `push:` | Couvert | `.github/workflows/deploy-netlify-release.yml` (« Netlify — republier le site ») | aucun |
| Suite de câblage dédiée | Couvert | `forge-armory/tests/logique/netlify-tags.test.ts` — 16/16 (bloc `on:` analysé, garde, hook après upload, secret par `env:`, spec citée) | aucun |

### 2. Tâches

Pas de fichier `TACHES-*.md` (chantier lancé avant la mise en service de la méthode, spec §3.2) ; les points ouverts sont listés en §4.

### 3. Hors périmètre et Constitution

- [x] `git diff origin/main...HEAD --stat` relu : uniquement `netlify.toml`, `release.yml`, `deploy-netlify-release.yml`, `netlify-tags.test.ts`, spec, CONVERGENCE, INDEX, TODO, GUIDE-MISE-EN-LIGNE, DEVLOG — aucun fichier de `src/`, `electron/`, aucune config d'application (les workflows touchés sont le périmètre même du chantier, déclaré en spec §2)
- [x] Aucun test affaibli pour passer ; aucune assertion supprimée
- [x] Aucune écriture chez Bungie (Article II) ; rien d'interne dans les exports (Article X)
- [x] Aucun ajout non demandé (règle, filtre, restriction, envoi réseau applicatif) — l'appel du hook est le périmètre déclaré
- [x] `npx tsc -b` 0 erreur · `npm run test:logique` N/N · `npm run build` OK · CI verte

### 4. Écarts et travail restant

| N° | Écart constaté | Gravité | Tâche ajoutée |
|---|---|---|---|
| 1 | La branche n'était pas à jour de `main` (lots A/B + méthode) | Important | (a) Fusionner `origin/main` dans la branche, CI relancée |
| 2 | La spec ne disait pas que le hook construit la **tête de `main`**, pas le commit exact du tag | Important | (b) Note ajoutée à la spec §2 |
| 3 | Coquille « ⚠️f » dans `netlify.toml`, `release.yml`, `deploy-netlify-release.yml` (3 occurrences) | Mineur | (c) Remplacée par « ⚠️ » |
| 4 | TODO/INDEX/DEVLOG pas encore au statut « validée » | Important | (d) Mis à jour (TODO §0 et ligne crédits, INDEX, entrée DEVLOG) |

### 5. Verdict

- ✅ **Convergé** le 19/12/2026 : les quatre points (a)–(d) sont appliqués sur le dernier commit de la branche (SHA rapporté dans la description de la PR #111) ; tous les critères du §5 sont couverts, aucune tâche ouverte, aucun écart bloquant ou important restant. La PR peut passer à la checklist de livraison et au test d'Ory.
