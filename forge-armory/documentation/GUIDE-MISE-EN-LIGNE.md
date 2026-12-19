# GUIDE — Mise en ligne de Forge Armory (site web, préversion, logiciel Windows)

> **État au 13/12/2026** : le site public **`https://forge-armory.orynick.fr`** est en **0.8.0**, construit depuis `main`. Le lot A d'ergonomie est en recette sur la branche `draft-ergonomie`, en version **`0.9.0-provisoire`**.
> Ce guide garde les pas-à-pas pour la reproductibilité : mise à jour du site, préversion d'une branche, applications Bungie, versions, logiciel Windows. Il complète la spec `specs/SPEC-MOBILE-PHASE-0-2026-11-05.md` (annexe A).
>
> **Règle du projet** : aucune action sur Netlify (déploiement, réglage, variable) sans l'accord explicite d'Ory.

## 1. Ce qui est déjà en place (ne pas refaire)

- **Dépôt GitHub** : `Orynick/Forge-Armory` (public). Le site est construit depuis **`main`**.
- **Netlify** : projet importé depuis GitHub, dossier de base `forge-armory`, `netlify.toml` à la racine du dépôt (build, Node 24, redirection SPA « toute adresse inconnue renvoie l'appli », déploiements de branches et previews de PR **neutralisés** pour économiser les crédits).
- **Deux applications Bungie** (une par adresse) :
  - **« web »** : OAuth Public, adresse de retour `https://forge-armory.orynick.fr/auth/callback`, Origin Header = `https://forge-armory.orynick.fr`, lecture d'inventaire + Move/Equip ;
  - **« bureau »** (logiciel installé et développement local) : adresse de retour `https://127.0.0.1:5173/auth/callback`.
- **Variables Netlify** (production) : `VITE_BUNGIE_API_KEY`, `VITE_BUNGIE_CLIENT_ID`, `VITE_BUNGIE_REDIRECT_URI` (= l'adresse de retour de l'application « web »). Le lien du bouton « Télécharger l'application » (`VITE_LIEN_TELECHARGEMENT_PC`) est fixé dans `netlify.toml`.
- **Variables du dépôt GitHub** (pour le `.exe`, voir §6) : `VITE_BUNGIE_API_KEY` et `VITE_BUNGIE_CLIENT_ID` de l'application « bureau ».
- **Clé API** : fournie par Netlify ou par les variables du dépôt, **jamais écrite dans les fichiers du dépôt** ; restreinte par le champ Origin Header (même approche que DIM). Elle reste lisible dans le code du site publié : elle identifie l'appli, ne donne accès à aucun compte (chaque visiteur se connecte avec SES identifiants Bungie).
- **Mode diagnostic** : réservé au compte du propriétaire sur le site ET dans le logiciel installé (`src/lib/proprietaire.ts`, constante `ID_COMPTE_BUNGIE_PROPRIETAIRE`).

## 2. Mettre le site public à jour (déploiement de `main`)

1. Fusionner la PR du chantier dans `main` (depuis GitHub, Constitution Article XII).
2. **Le site public se met à jour à la PUBLICATION D'UNE VERSION** (SPEC-NETLIFY-TAGS-2026-12-15, PR #111) : la dernière étape du workflow de release appelle le build hook Netlify, qui construit et publie le site ; tous les builds déclenchés par un push de commit sont annulés (`ignore = "exit 0"` dans `netlify.toml` — économie de crédits). **Conséquence** : un correctif fusionné dans `main` n'arrive sur le site qu'à la version SUIVANTE — ou tout de suite par la relance manuelle « Netlify — republier le site » (onglet Actions du dépôt GitHub → Run workflow). Relancer depuis l'interface Netlify (« Deploys → Trigger deploy ») reste possible, avec l'accord d'Ory.
3. Vérifier sur `https://forge-armory.orynick.fr` : version en pied de page, rechargement de page sans page blanche, connexion Bungie, bouton « Charger les données du jeu ».

## 3. Préversion d'une branche de chantier (ex. `draft-ergonomie`)

**But** : tester une branche sur une **adresse Netlify à part**, sans toucher au site public. Exemple de la recette 0.9.0 : `https://draft-ergonomie--<nom-du-site>.netlify.app` (le nom du site est celui de l'adresse `….netlify.app` affichée dans Netlify).

**Chaque envoi sur la branche relance un build et consomme des crédits Netlify** : on n'ouvre la préversion que le temps de la recette.

### 3.1 Bungie — une application pour l'adresse de préversion

Bungie n'accepte qu'**une adresse de retour par application** : l'application « web » ne peut pas servir à la préversion. Créer une troisième application en suivant le §5, avec :
- adresse de retour : `https://draft-ergonomie--<nom-du-site>.netlify.app/auth/callback` ;
- Origin Header : `https://draft-ergonomie--<nom-du-site>.netlify.app` ;
- mêmes autorisations que « web » (lecture d'inventaire + Move/Equip).

Noter sa clé API et son identifiant client (OAuth client_id).

### 3.2 Dépôt — autoriser le build de cette branche

Dans `netlify.toml`, les builds de branches sont neutralisés. Un bloc propre à la branche passe avant cette neutralisation (règle de Netlify : le contexte d'une branche nommée l'emporte sur le contexte général des branches) :

```toml
[context.draft-ergonomie]
  command = "npm run build"
  publish = "dist"
  # FR : ⚠️f AJOUT (17/12/2026, SPEC-NETLIFY-TAGS-2026-12-15 §2.5) - la préversion doit CONTINUER d'être construite alors que [build] ignore = "exit 0" annule tout build de commit : exit 1 = le build continue (sémantique Netlify, docs « Ignore builds »). SANS cette ligne, chaque envoi sur la branche est annulé et la préversion ne se met jamais à jour. / EN: required so the preview keeps building.
  ignore = "exit 1"

[context.draft-ergonomie.environment]
  # Affiche « v0.9.0-provisoire.ergonomie » en pied de page (vite.config.ts)
  FORGE_BRANCHE = "draft-ergonomie"
```

Ce bloc s'ajoute **sur la branche de chantier**, par une PR, quand Ory donne son accord pour la préversion. Il est retiré avant la PR finale vers `main` (§3.5).

### 3.3 Netlify — activer la branche et ses variables (accord d'Ory requis)

1. **Project configuration → Build & deploy → Branches and deploy contexts → Branch deploys** : choisir « Let me add individual branches » et ajouter `draft-ergonomie` (laisser les previews de PR désactivées).
2. **Project configuration → Environment variables** : pour `VITE_BUNGIE_API_KEY`, `VITE_BUNGIE_CLIENT_ID` et `VITE_BUNGIE_REDIRECT_URI`, ajouter une **valeur « Branch »** pour `draft-ergonomie` : les valeurs de l'application Bungie du §3.1 (adresse de retour = celle du §3.1). Les valeurs de production ne changent pas.
3. Lancer un déploiement de la branche (« Deploys → Trigger deploy » sur `draft-ergonomie`), ou attendre le prochain envoi sur la branche.

### 3.4 Vérifier la préversion

- Le pied de page affiche **`v0.9.0-provisoire.ergonomie`** (ou au moins `v0.9.0-provisoire`).
- La connexion Bungie revient bien sur la préversion (pas sur le site public).
- **Les sauvegardes ne suivent pas** : load-outs et souhaits sont rangés dans le navigateur, **par adresse**. Exporter depuis le site public, puis importer dans la préversion (la liste A-TESTER 0.9.0 détaille la marche à suivre).

### 3.5 Fermer la préversion (après la recette)

1. Netlify : retirer `draft-ergonomie` des branch deploys et supprimer les valeurs « Branch » des variables.
2. Dépôt : retirer le bloc `[context.draft-ergonomie]` de `netlify.toml` avant la PR finale vers `main`.
3. Bungie : l'application de préversion peut être supprimée, ou gardée pour une prochaine recette (il faudra alors changer son adresse si la branche change de nom).

## 4. Changer l'adresse du site (ex. nouveau domaine)

1. **Bungie** (bungie.net → Paramètres → Applications) : modifier l'application « web » — adresse de retour `https://<nouvelle adresse>/auth/callback` et Origin Header `https://<nouvelle adresse>`.
2. **Netlify** (réglages du site → Domain management) : ajouter le domaine ; mettre à jour `VITE_BUNGIE_REDIRECT_URI` dans les variables d'environnement.
3. **`forge-armory/index.html`** : mettre à jour les URL absolues des balises Open Graph (`og:url` = `https://<nouvelle adresse>`, `og:image` = `https://<nouvelle adresse>/og-image.png`) — les scrapers exigent une URL absolue (ajout du 23/11/2026).
4. Relancer un déploiement.

## 5. Créer une application Bungie supplémentaire (un environnement = une application)

1. bungie.net → Paramètres → Applications → **Créer une application**.
2. Type OAuth **Public** ; adresse de retour de l'environnement visé (`https://<adresse>/auth/callback` pour un site, `https://127.0.0.1:5173/auth/callback` pour le développement local) ; Origin Header = l'origine exacte.
3. Autorisations : lecture de l'inventaire ET « Move/Equip » (bouton « Appliquer en jeu »).
4. Noter la clé API et l'identifiant client, puis les mettre dans les variables de l'environnement (Netlify pour un site, `.env.local` pour le développement, variables du dépôt GitHub pour le `.exe`). Jamais dans un fichier du dépôt.

## 6. Versions : provisoire puis officielle

- La version vient de `package.json` et s'affiche en pied de page. Sur une branche `draft-<chantier>`, l'appli ajoute le nom du chantier (`0.9.0-provisoire.ergonomie`) ; sur `main`, elle s'affiche seule.
- **Pendant une recette**, la version porte le suffixe **`-provisoire`** (ex. `0.9.0-provisoire`, décision d'Ory du 13/12/2026) : on voit qu'il ne s'agit pas d'une version publiée.
- **À la livraison**, dans la PR finale : `package.json` passe à la version officielle (ex. `0.9.0`), puis, après la fusion dans `main`, on pose le tag `v0.9.0` (§7).
- **Ne jamais poser de tag sur une version provisoire** : le workflow du logiciel Windows se déclenche sur tout tag qui commence par `v` et contient deux points (`v*.*.*`), y compris `v0.9.0-provisoire`. Il publierait un `.exe`.

## 7. Publier une release Windows (installateur .exe fabriqué par la CI)

Le workflow `.github/workflows/release.yml` fabrique l'installateur NSIS sur un
runner `windows-latest` à chaque **tag `v*.*.*`** poussé, et l'attache à la
release GitHub du tag (créée si absente, notes depuis le CHANGELOG). **La
DERNIÈRE ÉTAPE du job publie le site Netlify** : elle appelle le build hook
(secret `BUILD_HOOK_NETLIFY`) — c'est le seul point d'entrée d'un build réel
depuis la SPEC-NETLIFY-TAGS-2026-12-15 (règle GitHub : un événement créé par
`GITHUB_TOKEN` ne déclenche pas d'autre workflow — le hook est donc appelé
dans ce job et non par un workflow séparé). Sans le secret, la version est
publiée sans mise à jour du site (message explicite). Avant de
fabriquer, il lance les tests d'interface listés dans
`tests/ui/PORTE-RELEASE.txt` : un échec bloque la release (Constitution,
Article IX).

**⚠️ Prérequis une fois pour toutes** : Vite incruste les variables `VITE_*` dans
le bundle **au moment du build** — un exe fabriqué sans elles affiche l'écran
« Configuration incomplète » (constaté sur v0.7.1). Deux **variables du dépôt**
sont donc requises (Settings > Secrets and variables > Actions > onglet
**Variables** — ce ne sont pas des secrets : client OAuth *Public*, la clé
identifie l'appli et ne donne accès à aucun compte, elle est déjà lisible dans
le JS du site publié) :

| Variable du dépôt | Valeur |
|---|---|
| `VITE_BUNGIE_API_KEY` | clé API de l'application Bungie **« bureau »** (celle du `.env.local` de développement) |
| `VITE_BUNGIE_CLIENT_ID` | OAuth client_id de l'application Bungie **« bureau »** |

La troisième valeur est une constante du workflow (interceptée par Electron,
jamais chargée) : `VITE_BUNGIE_REDIRECT_URI=https://127.0.0.1:5173/auth/callback`.

**Publier / corriger une release** : une fois la version officielle fusionnée
dans `main`, pousser le tag depuis `main` (`git tag v0.9.0 && git push origin v0.9.0`),
ou relancer manuellement le workflow (onglet Actions > « Release Windows » >
Run workflow, ref = le tag) — les assets sont ré-uploadés avec `--clobber`,
l'ancien exe est remplacé. Le workflow **échoue avant tout build** si les deux
variables sont absentes (aucun exe cassé ne peut plus être publié).

## 8. Rappel sécurité

- La clé API et l'identifiant du propriétaire sont lisibles dans le code du site publié : ce ne sont pas des secrets (la clé ne donne accès à aucun compte ; l'identifiant Bungie figure déjà dans l'adresse publique du profil bungie.net). En cas d'abus de la clé : la régénérer sur le portail Bungie et remplacer la variable Netlify — le logiciel installé, qui a sa propre application Bungie, n'est pas touché.
- Aucune donnée d'utilisateur n'est stockée chez Netlify ; tout vit dans le navigateur de chaque visiteur (IndexedDB, localStorage).
- La préversion est une adresse publique : quiconque la connaît peut l'ouvrir. Elle ne contient pas plus de secrets que le site public.
