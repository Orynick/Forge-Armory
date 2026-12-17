# SPEC-NETLIFY-TAGS-2026-12-15 — Builder Netlify uniquement sur les tags de version

- **Statut** : livrée le 15/12/2026 (branche `draft-netlify-tags`)
- **Demande** : l'utilisateur, 15/12/2026 — « builder Netlify uniquement sur les tags » (à la suite du point sur les crédits : ~200 commits/mois sur `main`, chaque push coûtant un build).

## 1. Problème

Chaque push sur `main` déclenche un build Netlify (~1-2 min). Le plan gratuit (300 min/mois) est épuisé en quelques jours à la cadence actuelle ; le site en ligne reste alors sur son dernier build réussi, parfois plusieurs versions en retard. Les previews et builds de branches sont déjà neutralisés (07/11) — reste le flux de production.

## 2. Solution retenue

Un build n'a lieu **que pour les versions** (tags `vX.Y.Z`), déclenché **par la publication d'une release GitHub** :

1. **Garde `ignore` dans `netlify.toml`** — Netlify évalue cette commande avant tout build : code 0 = build, code non nul = build **ignoré** (consommation quasi nulle, pas d'échec dans la liste des deploys). La garde compare le SHA du commit construit aux tags `refs/tags/v*` du dépôt (via `git ls-remote`, dépôt public, aucun jeton). **Repli** : si la vérification échoue (réseau), le build a lieu — disponibilité d'abord.
2. **Workflow `deploy-netlify-release.yml`** — déclenché sur `release: published` : il appelle le **build hook Netlify** (secret `BUILD_HOOK_NETLIFY`). C'est le seul point d'entrée d'un build réel : le push du tag ne déclenche pas Netlify de lui-même, c'est le hook qui le fait au moment de la livraison. Sans le secret, l'étape s'annule proprement avec la marche à suivre.

**Pourquoi le hook et pas le seul garde** : le tag arrive *après* le push du commit sur `main` — un garde seul sauterait le push (non taggé) et le tag ne déclencherait jamais rien : aucune version ne serait déployée. Le hook débloque la séquence : release publiée → hook → build du commit tagué (tête de `main`) → la garde laisse passer.

## 3. Réglages à faire une fois (interface)

1. `app.netlify.com` → Site settings → **Build hooks** → créer un hook (ex. « releases ») ;
2. GitHub → Settings → Secrets and variables → Actions → **`BUILD_HOOK_NETLIFY`** = l'URL du hook.

Jusqu'à ces réglages, le comportement est déjà économe : tous les builds automatiques non tagués sont ignorés (le site reste sur son dernier build publié, comme aujourd'hui en période de quota).

## 4. Non-buts

- Le build lui-même reste chez Netlify (~2 min par version, 1 par release) — pas de migration du build vers GitHub Actions (piste possible plus tard : déploiement par l'API Netlify, zéro build minute).
- Le déploiement d'un commit `main` non tagué reste possible à la main (bouton « Trigger build » de l'interface, la garde laisse passer si le commit est tagué ; sinon utiliser « Retry with cleared cache » après un tag).

## 5. Acceptation

- `netlify.toml` : directive `ignore` présente, comparant le SHA aux tags `refs/tags/v*`, avec repli de disponibilité ;
- Workflow sur `release: published` appelant le hook, s'annulant proprement sans le secret ;
- Suite de câblage dédiée dans la batterie logique ; tsc 0, batterie N/N, build OK.
