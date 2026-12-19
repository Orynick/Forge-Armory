# SPEC-NETLIFY-TAGS-2026-12-15 — Builder Netlify uniquement sur les tags de version

- **Statut** : **validée (Ory, 19/12/2026)** (corrigée le 17/12/2026 après la relecture de Claude de la PR #111 ; première version du 15/12 écartée, cf. §6)
- **Demande** : Ory, 15/12/2026 — « builder Netlify uniquement sur les tags » (à la suite du point sur les crédits : ~200 commits/mois sur `main`, chaque push coûtant un build).

## 1. Problème

Chaque push sur `main` déclenche un build Netlify (~1-2 min). Le plan gratuit (300 min/mois) est épuisé en quelques jours à la cadence actuelle ; le site en ligne reste alors sur son dernier build réussi, parfois plusieurs versions en retard. Les previews et builds de branches sont déjà neutralisés (07/11) — reste le flux de production.

## 2. Solution

Un build n'a lieu **qu'à la publication d'une version**, déclenché par un **build hook** Netlify :

1. **`netlify.toml`, section `[build]` : `ignore = "exit 0"`** — règle officielle Netlify (« Ignore builds », docs.netlify.com) : **exit 0 = build ANNULÉ** (exit 1 = build continue ; la première version de cette spec avait la sémantique inversée). Tous les builds déclenchés par un push de commit (production `main`, branches) sont donc annulés avant de consommer quoi que ce soit ;
2. **Règle officielle Netlify** : un build déclenché par un **build hook** n'est **jamais soumis** à `ignore` — c'est donc le hook qui publie le site ;
3. **Le hook est appelé à la DERNIÈRE étape de `.github/workflows/release.yml`** (après l'upload du `.exe`) — et non par un workflow séparé `release: published` : règle officielle GitHub (« Triggering a workflow from a workflow »), **un événement créé par `GITHUB_TOKEN` ne déclenche pas d'autre workflow** ; or la release est créée par `release.yml` avec `GITHUB_TOKEN` — le déclencheur `release: published` ne se serait jamais activé. Le secret `BUILD_HOOK_NETLIFY` passe par `env:`, jamais interpolé dans le script ; sans lui, message + sortie propre ;
4. **Relance manuelle** : `deploy-netlify-release.yml` garde UNIQUEMENT `on: workflow_dispatch` (nom « Netlify — republier le site ») — Ory peut republier le site depuis l'onglet Actions (ex. correctif urgent) ;
5. **Préversion** (ex. `draft-ergonomie`) : le bloc `[context.<branche>]` décrit dans GUIDE-MISE-EN-LIGNE §3.2 devra contenir **`ignore = "exit 1"`** (la branche de préversion doit continuer d'être construite) — le bloc vit sur la branche de chantier, jamais sur `main`.

**Conséquence assumée** : un correctif fusionné dans `main` n'arrive sur le site public qu'**à la version suivante** (ou par la relance manuelle « Netlify — republier le site »).

**Le hook construit le dernier état de `main`, pas le commit exact du tag** (un build hook Netlify construit la tête de la branche de production). Si `main` a reçu un commit entre la pose du tag et la fin de `release.yml`, le site publie ce `main`-là ; c'est acceptable puisque `main` ne reçoit que du validé (Article XII). Même chose pour une relance manuelle de `release.yml` sur un ancien tag ou pour « Netlify — republier le site ».

## 3. Réglages à faire une fois (accord explicite d'Ory requis pour toute action Netlify)

1. Netlify → **Project configuration › Build & deploy › Continuous deployment › Build hooks** → créer un hook (ex. « releases ») ;
2. GitHub → Settings → Secrets and variables → Actions → **`BUILD_HOOK_NETLIFY`** = l'URL du hook.

En attendant ces réglages, aucun push ne construit plus rien (économie immédiate) ; le site reste sur son dernier build publié jusqu'à la première version publiée avec le hook.

## 4. Non-buts

- Le build lui-même reste chez Netlify (~2 min par version, 1 par release) — pas de migration du build vers GitHub Actions (piste possible plus tard : déploiement par l'API Netlify, zéro build minute) ;
- Aucune action automatique sur Netlify ni sur les secrets GitHub : les réglages se font par Ory, après validation de cette spec.

## 5. Acceptation

- `netlify.toml` : `[build] ignore = "exit 0"` ; contextes économes (branch-deploy / deploy-preview) conservés ;
- `release.yml` : étape hook en DERNIÈRE position (après l'upload), `env:` pour le secret, sortie propre sans lui ;
- `deploy-netlify-release.yml` : `workflow_dispatch` uniquement, aucun `release:` ni `push:` ;
- Suite de câblage `netlify-tags.test.ts` dédiée ; tsc 0, batterie N/N, build OK, CI verte.

## 6. Historique de la spec

- **19/12/2026 — validée par Ory** après la relecture (Converge) de Claude ; ajout de la note sur le commit construit par le hook (§2).
- **15/12/2026 — première version, ÉCARTÉE** : garde `ignore` comparant le SHA du commit aux tags (`git ls-remote`) + workflow déclenché par `release: published`. **Deux défauts bloquants, constatés par la relecture de Claude du 17/12** : (A) la sémantique était **inversée** — chez Netlify, exit 0 = build ANNULÉ, exit 1 = build continue (docs.netlify.com « Ignore builds ») : la première version construisait donc tous les commits non tagués et n'économisait rien, et ses replis « disponibilité » annulaient au contraire les builds ; (B) le workflow ne se serait **jamais déclenché** : un événement créé par `GITHUB_TOKEN` ne lance pas d'autre workflow (docs GitHub). La solution du §2 les corrige tous les deux.
