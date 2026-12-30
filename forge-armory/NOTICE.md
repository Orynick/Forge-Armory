# Forge Armory — Notice d'utilisation

> Dans l'appli, ce mode d'emploi est remplacé par l'aide : bouton « ? Aide » en haut à droite. Ce fichier reste pour les développeurs (fabriquer l'appli, créer son application Bungie).

**Destiny 2 Build Analyzer**, par Orynick/Orygamer. Ce document explique comment installer, configurer et utiliser l'application. Pour un aperçu rapide, voir le `README.md`.

**Sommaire** : Démarrage · Créer votre application Bungie · Fabriquer le logiciel installable · Fonctionnalités · Comprendre le score · Télécharger les Manifests · Loadouts · Le Legendarium (lire le Lore) · La page Carrière (vos statistiques) · La page Accomplissements (vos Triomphes) · Le Courrier (postmaster) · Crédits et données externes.

---

## Démarrage

**Prérequis** : [Node.js](https://nodejs.org) **version 24.22.1 ou plus
récente** doit être installé (les versions antérieures sont refusées par
l'application — un message vous dira laquelle utiliser si besoin).

1. Dans une fenêtre de commande (`cmd`) ouverte dans le dossier du projet :
   ```
   npm install
   ```
2. Si le fichier `.env.local` n'existe pas encore, créez-le en suivant
   **« Créer votre propre application Bungie »** juste en dessous.
3. Lancez l'appli :
   ```
   npm run dev
   ```
4. Ouvrez **https://127.0.0.1:5173** dans votre navigateur.

**Windows (cmd)** : supprimez complètement l'ancien dossier avant
d'extraire un nouveau ZIP (ne pas écraser par-dessus), puis refaites
`npm install`. ⚠️ **Mettez d'abord votre `.env.local` de côté** et
recopiez-le dans le nouveau dossier : sinon il faudra refaire l'étape D
ci-dessous.

---

## Créer votre propre application Bungie (pas à pas, débutants bienvenus)

Pour fonctionner, l'appli doit se présenter à Bungie avec une **clé
d'application**. Cette section explique comment créer la vôtre,
gratuitement, en une dizaine de minutes. **À faire une seule fois.**

> 💡 **Vous avez reçu une archive où le fichier `.env.local` est déjà
> présent ?** La clé vous est fournie : sautez cette section.

### Ce que vous allez obtenir

Deux valeurs, à recopier dans un petit fichier de réglages :
- une **API Key** — un long code de lettres et de chiffres (32 caractères) ;
- un **OAuth client_id** — un nombre de quelques chiffres.

Ni l'une ni l'autre ne donne accès à votre compte : elles identifient
seulement *l'application*. Votre mot de passe Bungie n'est jamais demandé
par l'appli — vous vous connectez directement sur le site de Bungie.

### Étape A — Ouvrir le portail développeur de Bungie

1. Allez sur **https://www.bungie.net/en/Application**
2. Connectez-vous avec votre compte Bungie habituel si on vous le demande.
3. Cliquez sur **Create New App** (« Créer une nouvelle application »).

### Étape B — Remplir le formulaire

Le formulaire est en anglais. Remplissez **exactement** comme ceci :

| Champ (en anglais) | Ce qu'il faut mettre |
|---|---|
| **Application Name** | Le nom de votre choix, ex : `Forge Armory (perso)` |
| **Website** | `https://127.0.0.1:5173` |
| **Application Status** | `Private` |
| **OAuth Client Type** | **`Public`** ⚠️ surtout pas `Confidential` |
| **Redirect URL** | `https://127.0.0.1:5173/auth/callback` |
| **Scope** (cases à cocher) | la case de **lecture** de l'inventaire et du coffre (*Read your Destiny vault and character inventory*) **et** celle qui permet de **déplacer / équiper** des objets (*Move or equip Destiny gear and other items*) |
| **Origin Header** | `https://127.0.0.1:5173` |

Puis cochez l'acceptation des conditions d'utilisation et validez.

⚠️ **Les trois pièges les plus fréquents** — recopiez les adresses au
caractère près, le plus simple est de les copier-coller depuis ce
document :
- `https` avec un **s** (pas `http`) ;
- `127.0.0.1` et **jamais** `localhost` (Bungie refuse `localhost`) ;
- aucune barre oblique `/` en trop à la fin, aucun espace.

### Étape C — Récupérer vos deux valeurs

Sur la page de votre application qui s'affiche ensuite, repérez :
- **API Key** → copiez-la dans un coin (par ex. un Bloc-notes ouvert) ;
- **OAuth client_id** → copiez-le aussi.

(S'il existe un champ *OAuth client_secret*, ignorez-le : l'appli n'en a
pas besoin.)

### Étape D — Créer le fichier de réglages `.env.local`

Dans le dossier du projet se trouve un fichier modèle nommé
**`.env.example`**. On va en faire une copie remplie, nommée
**`.env.local`**.

1. **Faites d'abord apparaître les extensions de fichiers** (sinon Windows
   cache la fin des noms et le piège de l'étape 5 devient invisible) :
   dans l'Explorateur de fichiers, menu **Affichage** → **Afficher** →
   cochez **Extensions de noms de fichiers**.
2. Faites un **clic droit** sur `.env.example` → **Ouvrir avec** →
   **Bloc-notes**.
3. Collez vos valeurs **juste après le signe `=`**, sans espace ni
   guillemets. Ne touchez pas à la troisième ligne. Le résultat doit
   ressembler à ceci (valeurs d'exemple, les vôtres seront différentes) :
   ```
   VITE_BUNGIE_API_KEY=0123456789abcdef0123456789abcdef
   VITE_BUNGIE_CLIENT_ID=12345
   VITE_BUNGIE_REDIRECT_URI=https://127.0.0.1:5173/auth/callback
   ```
   (Les lignes commençant par `#` sont des commentaires, vous pouvez les
   laisser.)
4. Menu **Fichier** → **Enregistrer sous…**, puis :
   - dossier : le **même dossier** que `.env.example` ;
   - **Type** : choisissez **Tous les fichiers (\*.\*)** — c'est
     indispensable ;
   - **Nom du fichier** : `.env.local`
   - **Encodage** : `UTF-8`
   - cliquez sur **Enregistrer**.
5. **Vérifiez** dans l'Explorateur que le fichier s'appelle bien
   `.env.local` et **pas** `.env.local.txt`. S'il porte `.txt` à la fin,
   renommez-le (clic droit → Renommer) en retirant `.txt`.

### Étape E — (Re)lancer l'appli

L'appli ne lit ce fichier **qu'au démarrage**. Si elle tournait déjà,
fermez la fenêtre de commande (ou appuyez sur `Ctrl` + `C` dedans), puis
relancez `npm run dev`. Ouvrez ensuite **https://127.0.0.1:5173** (et non
`localhost:5173`) et cliquez sur **Connexion Bungie.net**.

### Si ça ne marche pas

| Ce que vous voyez | Cause probable |
|---|---|
| Une page d'erreur sur le site de Bungie au lieu de l'écran de connexion | La *Redirect URL* ne correspond pas **exactement** à `https://127.0.0.1:5173/auth/callback` sur votre application Bungie |
| Vous revenez sur l'appli mais restez « non connecté » | *OAuth Client Type* réglé sur `Confidential` au lieu de `Public` |
| Message d'erreur mentionnant l'**API Key** | Clé mal recopiée : espace en trop, caractère manquant ou guillemets |
| Le bouton de connexion ne fait rien ou les réglages semblent vides | Fichier nommé `.env.local.txt`, ou appli pas relancée après la création du fichier |
| Le navigateur refuse la page ou Bungie refuse la redirection | Appli ouverte via `localhost` au lieu de `127.0.0.1` |

🔒 **Ce fichier `.env.local` est à vous** : ne le partagez pas. Il est
automatiquement exclu des sauvegardes de code (`.gitignore`).

### Note — partager l'appli avec quelqu'un

Deux formats d'archive « invité » existent :
- **avec clé** : `.env.local` inclus, prêt à l'emploi. Votre clé ne donne
  accès à aucune de vos données, mais elle est enregistrée à votre nom
  chez Bungie : un abus pourrait la faire limiter ou bloquer. À réserver à
  des personnes de confiance.
- **sans clé** : l'invité suit cette section pour créer sa propre
  application. Zéro exposition pour vous.

⚠️ Bungie **exige du HTTPS** même en local : c'est pour ça que l'appli
lance son serveur via `vite-plugin-mkcert` (déjà configuré). Au premier
`npm run dev`, acceptez l'installation du certificat local si Windows le
demande, puis l'avertissement du navigateur (« Avancé » → « Continuer »).

---

## Fabriquer le logiciel installable (Windows)

L'appli peut être transformée en **vrai logiciel Windows** : une icône sur
le bureau, une fenêtre à elle, plus besoin d'ouvrir une fenêtre de
commande ni de taper `npm run dev`.

⚠️ **Étape à faire une fois, sur votre PC** : la fabrication télécharge
Electron (~150 Mo), ce que l'environnement de Claude ne peut pas faire
(pas d'accès Internet). Tout le reste est déjà prêt dans le projet.

### Fabriquer l'installateur

Dans une fenêtre de commande ouverte dans le dossier du projet :

```
npm.cmd install
npm.cmd run electron:build
```

(Sous PowerShell, écrire `npm.cmd` et non `npm` : la commande `npm` seule
y est bloquée par la politique d'exécution des scripts de Windows.)

La première commande installe les outils. Depuis Electron 42 (le projet
utilise Electron 45 depuis la v0.5.1), le moteur Electron n'est plus
téléchargé à ce moment-là, mais la première fois qu'il sert (premier
`electron:dev` ou première fabrication) : prévoir quelques minutes et une
connexion Internet ce jour-là. La seconde commande produit l'installateur
dans un nouveau dossier **`installateur/`**, nommé
`Forge-Armory-Setup-<version>.exe`. Double-cliquez dessus pour
installer. Electron 45 ne fonctionne que sur Windows **64 bits**.

⚠️ **Chemin du projet : court et SANS ESPACE.** La fabrication de
l'installateur (étape `makensis` d'electron-builder) échoue si le chemin
complet du projet dépasse ~260 caractères (limite `MAX_PATH` de Windows) ou
contient un espace dans un dossier intermédiaire : `makensis.exe` ne trouve
alors pas ses propres fichiers `.nsh` et s'arrôte avec
`could not open file: ...\node_modules\app-builder-lib\templates\nsis\include\allowOnlyOneInstallerInstance.nsh`.
Si cela arrive, **déplacez le projet dans un dossier court sans espace**
(ex: `C:\forge-armory`) et relancez `npm.cmd install` puis
`npm.cmd run electron:build` depuis ce nouveau dossier. **Pour tester sans
refaire l'installateur**, le dossier `installateur\win-unpacked\` contient
déjà l'application complète (`Forge Armory.exe`) : lancez-le directement.

### Tester sans fabriquer l'installateur

Plus rapide pendant la mise au point : lancez le serveur habituel dans une
première fenêtre de commande, puis la coquille dans une seconde.

```
npm run dev            (fenêtre 1, à laisser ouverte)
npm run electron:dev   (fenêtre 2)
```

### À savoir

- **Renommage en Forge Armory (05/10/2026).** Installer la nouvelle version **par-dessus** l'ancienne : Windows
  la reconnaît (même identifiant d'installation) et la remplace ; vos builds enregistrés, vos réglages de
  pondération et le cache du Manifest sont conservés (le logiciel retrouve son ancien dossier de données au
  démarrage, voir `electron/dossierDonnees.cjs`). Un « ⬇ Exporter tout » préalable reste une bonne précaution.
  Le raccourci de la barre des tâches, s'il était épinglé, est à épingler de nouveau. **Ne renommez pas** le `name` de `package.json`, l'`appId` ni les clés de stockage `d2-build-analyzer…` : ce sont
  des identifiants internes, invisibles, qui protègent vos données. Le NOM DU DOSSIER du projet, lui, est libre
  (`forge-armory` depuis le 05/10/2026) : il n'a aucun effet sur vos données.
- **L'avertissement Windows au premier lancement** (« Windows a protégé
  votre ordinateur ») est normal pour un installateur non signé :
  cliquez sur **Informations complémentaires** puis **Exécuter quand
  même**. Le faire disparaître demanderait un certificat payant
  (~100 à 300 €/an).
- **La connexion Bungie fonctionne sans rien changer sur le portail.**
  Bungie renvoie vers `https://127.0.0.1:5173/auth/callback` ; le logiciel
  **intercepte** cette redirection dans la fenêtre de connexion et en
  extrait le code, sans jamais charger cette adresse. Aucun serveur ni
  certificat n'est embarqué dans le logiciel.
- **Votre clé est incluse dans le logiciel fabriqué** : elle est lue dans
  `.env.local` au moment de la fabrication. Ne distribuez donc pas votre
  `.exe` — pour partager l'appli, utilisez les archives « invité »
  décrites plus haut.
- **Taille** : environ 150 Mo installés (le logiciel embarque son propre
  moteur d'affichage).
- **Export d'un build en image (JPEG, PNG) ou en PDF** : uniquement dans le
  logiciel installé (dans le navigateur, ces boutons sont grisés). Le
  logiciel dessine la fiche dans une fenêtre invisible et isolée, puis la
  capture ou l'imprime : l'image fait 1800 px de large, le PDF tient sur
  une page. Le fichier JSON et la copie en texte, eux, fonctionnent
  partout.

---

## Où sont conservés mes builds sauvegardés ?

- **Version en ligne (site web)** : dans le **cache de votre navigateur**. Ils ne suivent pas votre compte Bungie : vider les données du site ou changer de navigateur les effacerait. Un bandeau vous le rappelle en haut du panneau « Loadouts » (cochable « Ne plus afficher »). **Pensez à l'export** : le **JSON** se réimporte ici OU dans l'application installée (bouton « Importer ») ; les exports texte, infographie (JPEG/PNG) et PDF gardent aussi une copie.
- **Application installée (Windows)** : dans le **dossier de données persistant** de l'application (`%APPDATA%`) — vos builds survivent aux mises à jour et au vidage du navigateur. Les exports JSON fonctionnent dans les deux sens avec la version en ligne.

## Fonctionnalités

| Bloc | État |
|---|---|
| Blocs repliables (Inventaire, Doctrine, Mon Build, Artefact, Partage) | ✅ Fonctionnel |
| Connexion Bungie (OAuth, profil, inventaire, coffre) | ✅ Fonctionnel |
| Manifest (téléchargement, recherche bilingue, cache d'instance) | ✅ Fonctionnel — rechargé automatiquement au démarrage ; si Bungie publie une nouvelle version, elle est **téléchargée automatiquement** (seulement dans ce cas ; le tout premier téléchargement reste un clic) |
| Doctrine — sous-classes, aspects, fragments, capacité réelle en fragments | ✅ Fonctionnel |
| Mon Inventaire / Coffre — filtres, recherche, doublons, popup Détails, section 📨 Courrier | ✅ Fonctionnel |
| Icônes (classes, armures, 18 types d'armes, activités, éléments) | ✅ Fonctionnel |
| Anti-champion — armatures d'armes + jetons du jeu + armures exotiques | 🟡 20 armatures sur 27 recensées |
| Bonus de set d'armure (affichage) | ✅ Fonctionnel — données réelles du Manifest |
| Loadouts (sauvegarde locale, icônes, équipement en jeu, export/import) | ✅ Fonctionnel — équipement sur le personnage de la classe du build ; fenêtres « Modifier... » (nom, description, icône) et « Exporter... » (texte, JPEG, PNG, PDF, JSON) |
| Fiche d'un build (« 👁 Voir » dans les Loadouts) | ✅ Fonctionnel — tout le contenu du build en une vue |
| Partage d'un build : fichier JSON, texte, image JPEG/PNG, PDF | ✅ Fonctionnel — depuis la fiche, ou depuis le bloc « Partage du build » sans enregistrer ; images et PDF dans le logiciel installé uniquement |
| Pondération personnalisée des piliers (réglages nommés) | ✅ Fonctionnel — bloc « 0. Contexte du build » |
| Type de munitions des armes (principales, spéciales, lourdes) | ✅ Fonctionnel (v0.2.9) — icône à droite de l'élément, partout |
| Logiciel installable Windows (Electron) | ✅ Fonctionnel — voir « Fabriquer le logiciel installable » |
| Sélecteur d'artefact (7 artefacts, 147 perks, contraintes de tiers) | ✅ Fonctionnel |
| Bouton « Équiper le build en jeu » | ✅ Fonctionnel (armes et armures ; la Doctrine reste manuelle) |
| Sélecteur de contexte (Neutre / Roaming / DPS / PvP) | ✅ Fonctionnel — bloc « 0. Contexte du build » + pondération des stats |
| Filtre d'**élément de dégâts** (Cinétique, Solaire, Cryo-électrique, Abyssal, Stase, Filobscur) dans la recherche du Manifest, Mon Inventaire et le Coffre | ✅ Fonctionnel — porte sur les armes |
| Bouton **« Aller à »** (recherche du Manifest → Mon Inventaire, filtré sur l'objet) | ✅ Fonctionnel |
| Export infographique : logos de section, icônes de classe, d'élément et de contexte | ✅ Fonctionnel — logos de section : Doctrine, Armes, Armure, Artefact |
| Bouton **« Transférer vers »** (Mon Inventaire et Coffre → personnages et Coffre) | ✅ Fonctionnel — objet équipé ou au courrier non transférable, confirmation, un transfert à la fois |
| Onglet **Forge**, vue **Collection** (toutes les armes du jeu, leurs perks possibles, grisées si jamais obtenues) | ✅ Fonctionnel — consultation seule |
| Onglet **Forge**, vue **Inventaire** (vos armes possédées : roll réel et simulation des perks et du mod) | ✅ Fonctionnel — simulation locale, rien n'est modifié dans le jeu ; **le score en tient compte** |
| Onglet **Forge**, vue **Inventaire** : vos **armures** possédées (emplacements, mods et ajustements, simulation avec statistiques avant → après) | ✅ Fonctionnel — quand votre exemplaire ne liste aucun mod possible, les plugs du modèle du jeu complètent (marqués « possibles ») ; les emplacements identiques sont regroupés (× N) |
| Onglet **Forge**, vue **Collection** : toutes les **armures** du jeu (grisées si jamais obtenues, ensemble et bonus) | ✅ Fonctionnel — consultation seule |
| Barre de la Forge : boutons **Armes / Armures** avec les logos officiels, à droite des boutons Collection / Inventaire | ✅ Fonctionnel |
| Bouton **« Appliquer en jeu »** (Forge — fenêtre Détails et cartes des armures ; fenêtre Détails et icône des cartes d'armes) | ✅ Fonctionnel — écrit RÉELLEMENT les mods/perks simulés sur votre compte Bungie (`InsertSocketPlugFree`), derrière un écran de confirmation qui liste chaque prise (actuelle → visée) ; arrêt au premier refus avec le message exact de Bungie ; re-lecture de l'inventaire après succès. La simulation seule n'écrit jamais rien (v0.6.0) |
| **Filtre `source:`** dans la recherche du Manifest (Raid, Donjon, Trials, par activité…) | ✅ Fonctionnel — 13 catégories et une entrée par raid/donjon ; autocomplétion en tapant « source: » |
| **Saison de sortie** en clair sur la fiche d'un résultat de recherche | ✅ Fonctionnel — nom, numéro et dates |
| **Catégorie de source** en clair sur la fiche (« — Raid — Source: "Last Wish" Raid ») | ✅ Fonctionnel — tables dérivées de d2-additional-info (MIT) |
| Section **« Crédits »** (pied de page) | ✅ Fonctionnel — pop-up : projet de fan non affilié à Bungie + crédit MIT |
| Onglet **Legendarium** — bibliothèque de Lore (Grimoire D1, Légendes D2, armes, armures, cosmétiques) | ✅ Fonctionnel — lecture passive, recherche avancée, parcours inverse, bouton « 📖 Lire le Lore » dans les fiches, export infographique PNG |
| Page **Carrière** — statistiques du compte (bouton du bloc Connexion) | ✅ Fonctionnel — temps de jeu (total + par classe) et toutes les statistiques de carrière (74 libellés traduits en français) |
| Page **Accomplissements** — Triomphes du compte, groupés par sceau (bouton du bloc Connexion) | ✅ Fonctionnel — tous les triomphes (obtenus et à obtenir), recherche avancée, compteur global, score total |

---

## Le Legendarium : lire le Lore

L'onglet **Legendarium** (anciennement « Bibliothèque ») est une bibliothèque de Lore en **lecture passive** : aucune écriture, aucun état persistant, aucun impact sur le scoring ni le build.

- **Quatre sections** : Grimoire D1 (6 livres / 834 cartes FR, hors-ligne), Légendes D2 (navigation par livres comme en jeu, depuis le Manifest), armes et armures (par type, ensemble et classe), cosmétiques (Spectres, Vaisseaux, Passereaux, autres).
- **Recherche avancée** : mots-clés, guillemets `"…"` pour une phrase exacte, `+mot` pour un terme obligatoire, `-mot` pour exclure, case « Aa » pour respecter la casse.
- **Parcours inverse** : chaque page de Lore liste les **objets qui la portent** (armes, armures, cosmétiques), avec un clic direct vers la fiche de l'objet.
- **Bouton « 📖 Lire le Lore »** dans les fiches Détails (Inventaire, Coffre, Mon Build, Forge — armes et armures) : lien profond vers la page du Lore de l'objet, avec bouton de retour.
- **Export infographique** : bouton « ⟳ Exporter en image » en haut à droite de chaque page — génère un PNG (1200 px) avec la palette de l'ère (parchemin D1 / hologramme D2), le filigrane Forge Armory centré, et le crédit Bungie / Destiny.

Le Legendarium fonctionne **hors-ligne** pour le Grimoire D1 (données embarquées) ; les sections D2 nécessitent le Manifest (chargé automatiquement au démarrage si une connexion Bungie est active).

---

## La page Carrière : vos statistiques de compte

Le bouton **« Carrière »** du bloc Connexion ouvre une page dédiée aux **statistiques de votre compte Bungie** (lecture seule, aucune modification en jeu).

- **Temps de jeu** : total et par classe (Titan, Chasseur, Arcaniste), avec les icônes de classe. Le total est lu depuis votre profil Bungie (composant « personnages »), avec un repli sur la statistique `secondsPlayed` de l'API si le profil ne le porte pas.
- **Statistiques de carrière** : **toutes les statistiques** retournées par l'API Bungie (`GetHistoricalStatsForAccount`, filtre « Carrière »), dans l'ordre de la réponse. Les libellés connus sont traduits en français (74 statIds : éliminations par type d'arme, distances en mètres, efficacités, scores, durées…). Une statistique inconnue affiche son identifiant brut (jamais renommée à l'aveugle). Les durées en secondes s'affichent en « X h Y min ».
- La page ne fait **qu'une seule requête réseau** à l'ouverture.
- Un **compteur** indique le nombre de statistiques affichées.
- En mode développement (`npm run dev`), un panneau de diagnostic détaille la structure de la réponse API et la source des données lues.

## La page Accomplissements : vos Triomphes par sceau

Le bouton **« Accomplissements »** du bloc Connexion ouvre une page dédiée à **tous vos Triomphes de compte** — obtenus et à obtenir — groupés **par sceau** (comme la hiérarchie Collections→Sceaux du jeu).

- **Compteur global en tête** : « X / Y triomphes obtenus · score total ».
- **Sceaux en cartes dans une grille** (plusieurs par ligne), repliés par défaut : icône, nom et titre (« débloqué » à 100 %) centrés, **barre de progression sous la carte** et **pourcentage en dessous** (ex. « 50 % »). Un clic sur une carte **déplie ses triomphes dans la carte**. Triez par **progression** ou par **nom**.
- Chaque triomphe affiche : icône, nom, description, progression des objectifs (« 3 / 10 »), badge ✅ (obtenu) ou ⬜ (à obtenir), et ses points.
- **Recherche avancée** dans tous les sceaux (nom + description des triomphes, nom du sceau) : guillemets `"phrase exacte"`, `+obligatoire`, `-exclu`, case « Aa » pour respecter la casse. Exemple : `+"solo sans mourir" -gambit`.
- Les triomphes **absents de votre profil** sont affichés comme « à obtenir » — jamais masqués, jamais estimés.
- Seuls les triomphes de **portée compte** sont listés (pas les triomphes de personnage).
- La vitrine « Solo sans mourir » reste disponible dans le tiroir du Build Analyzer.

> Données lues depuis votre profil Bungie (composant « records ») croisées avec le Manifest. Une donnée manquante affiche « non disponible » (jamais d'estimation).

---

## Filtre « source: » et saison de sortie (recherche du Manifest)

Dans la recherche du Manifest, le champ de texte accepte un **filtre de source** :

- un menu déroulant **« Source de l'objet »** filtre par **catégorie** (Raid, Donjon, Trials d'Osiris, Bannière de Fer, Crucible, Gambit, Nuit Noire / GM, Campagne, Quête exotique, Eververse, Événement, Passe de saison, Marchand) ;
- ou par **activité précise** : « Raid · Dernier Vœu », « Donjon · Prophétie »… (un raid puis un donjon, dans l'ordre de sortie) ;
- le filtre se **combine** par ET avec le texte de la recherche, la catégorie (Armes uniquement…), l'anti-champion et l'élément ;
- un objet sans source connue est simplement écarté, sans erreur ;
- la **saison de sortie** et la **catégorie de source** s'affichent en clair sur chaque résultat (armes et armures).

Sur chaque résultat de recherche d'arme ou d'armure : la **saison de sortie** en clair (« Saison de sortie : Season of the Forge (saison 5) — 2018-11-27 → 2019-03-04 ») et la **catégorie de source** avant la chaîne brute du jeu.

> Ces tables de correspondance (saisons, sources de loot) sont dérivées de **d2-additional-info** (Destiny Item Manager, licence MIT) et régénérées par un script du projet ; les noms de saisons et descriptions de sources sont des données Bungie. Le détail est dans la section « Crédits », en bas de l'application.

## Transférer un objet

Dans **Mon Inventaire** et dans le **Coffre**, chaque objet a un bouton **Transférer vers** :

- choisissez la destination (le Coffre ou l'un de vos personnages), puis **confirmez** ; un seul transfert à la fois ;
- d'un personnage à un autre, l'objet **passe par le Coffre** (deux opérations) : l'appli le précise avant de confirmer ;
- un objet **équipé** ne peut pas être transféré (le bouton est grisé) : équipez-en un autre à sa place en jeu, puis réessayez ;
- une **armure** ne peut aller que chez un personnage de **sa classe** ou au Coffre ;
- si la destination est pleine, Bungie refuse : l'appli l'explique et l'objet reste où il était (ou au Coffre si le transfert s'est arrêté à mi-chemin) ;
- un bandeau en haut de « Mon Inventaire » dit ce qui s'est passé. En cas de doute, **Recharger mon inventaire** remet l'affichage d'accord avec le jeu.

## Le Courrier (postmaster)

Les objets qui **attendent au courrier** (envois des vendeurs, récompenses
non ramassées…) apparaissent dans « Mon Inventaire », dans leur propre
section **📨 Courrier** (visible seulement s'il y a des objets en attente).
Ils y sont listés par emplacement, avec la note « un objet au courrier ne
peut pas être équipé ni transféré d'ici ».

- Le bouton **« Transférer vers »** y est **grisé avec l'explication** :
  un objet au courrier ne se déplace pas d'ici (il faut d'abord le
  récupérer en jeu).
- **« Équiper »** y est refusé avec le même message.
- Le courrier est **exclu** de « Mon Inventaire » (filtres/recherche) et du
  Coffre : il a sa propre section, à part.

## La Forge : Collection des armes

Chargez d'abord le Manifest (bloc « Recherche dans le Manifest » de Build Analyzer), puis ouvrez l'onglet **Forge** : la vue **Collection** liste les armes du jeu.

- **Comme dans le jeu** : une arme que vous avez obtenue au moins une fois est en couleurs ; une arme que vous n'avez jamais eue est **grisée**. Cela demande d'être connecté à Bungie : sinon (ou si Bungie refuse la lecture), aucune arme n'est grisée et le bandeau en explique la raison.
- **Filtres** : type d'arme, emplacement, rareté, élément, archétype, obtention, et recherche par nom (sans accents ni majuscules). « ✕ Réinitialiser les filtres » remet tout. Le menu **Source** propose par défaut les **Collections du jeu** ; « Hors Collections » montre les autres définitions d'armes (techniques, anciennes ou variantes), dont l'état « obtenue ou non » ne peut pas être connu : elles ne sont jamais grisées.
- **Cliquez une arme** : une fenêtre montre toutes ses colonnes de perks possibles, avec les **mêmes règles que le bouton « Détails »** de Mon Inventaire, du Coffre et de Mon Build (les mods en bas, sous « Mods utilisables »). Consultation seule : rien n'est modifié.
- **« Afficher les perks inutiles »** (désactivé par défaut) réaffiche les colonnes cosmétiques normalement masquées (souvenir, compte-frags, palier, ornement), marquées « inutile ».
- La vue **Inventaire** (vos armes possédées, simulation des perks et du mod) est décrite juste en dessous.

## La Forge : Inventaire de vos armes

Dans l'onglet **Forge**, la vue **Inventaire** montre **vos** armes (personnages et Coffre). Il faut être connecté à Bungie et avoir chargé le Manifest.

- **Charger mon inventaire** : un bouton (le chargement interroge Bungie). Les armures ne sont pas listées. Filtres : recherche par nom ou type, endroit où se trouve l'arme (Titan, Chasseur, Arcaniste, Coffre), « seulement les armes simulées ».
- **Cliquez une arme** : la fenêtre montre ses colonnes de perks, comme dans la Collection, avec **quatre niveaux** pour chaque perk : **✓ roll réel** (équipé en jeu) ; **contour gris clair** : disponible sur votre exemplaire mais non sélectionné en jeu (vous pourriez l'équiper) ; **nom grisé** : possible sur ce modèle d'arme mais pas disponible sur votre exemplaire ; **doré** : choisi pour la simulation. Une légende en haut de la fenêtre le rappelle. La disponibilité sur votre exemplaire est lue chez Bungie en même temps que l'inventaire : si une arme a été chargée avant la mise à jour, la légende le dit (« non lue ») et il suffit de **recharger l'inventaire**.
- **Simuler un autre roll** : cliquez une perk pour la simuler. Il n'y en a qu'**une par colonne** et un seul mod ; la perk simulée est dorée (« simulé »). Cliquez le roll réel, ou de nouveau la perk simulée, pour revenir au roll réel de la colonne ; « ↺ Revenir au roll réel » efface toute la simulation de l'arme.
- **Versions améliorées** : si votre arme est une arme améliorée (au moins un de ses perks réels est une version améliorée), la perk simulée est comptée **dans sa version améliorée** (« ▲ comptée »).
- **Rien n'est modifié dans le jeu.** La simulation est enregistrée **sur cet ordinateur** et rechargée au démarrage. « ✕ Effacer toutes les simulations » les efface toutes.
- **Mettre dans Mon Build** : dans la fenêtre d'une arme, ce bouton pose cette arme dans Mon Build (comme « + Ajouter » de Mon Inventaire). Rien n'est équipé en jeu.

### Armes façonnées (« forgées »)

- Les armes **façonnées** (celles dont les perks se changent à la **forge en jeu**, sur la table de façonnage) sont repérées par **l'icône du jeu**, en bas à gauche de leur vignette, dans la même teinte saumon qu'en jeu : dans la liste de la Forge (vue Inventaire), mais aussi dans **Mon Inventaire**, le **Coffre** et **Mon Build** ; la case **« Seulement les armes façonnées »** les isole. Le repérage s'appuie sur le perk équipé « Arme façonnée » de l'arme, **quelle que soit sa rareté** : les quelques exotiques façonnables portent la même icône.
- Dans les fenêtres (la Forge, et « Détails » de Mon Inventaire, du Coffre et de Mon Build), la même icône est posée **à gauche du nom** de l'arme façonnée. Il n'y a plus d'encadré explicatif : l'infobulle de l'icône dit que les perks se changent à la forge en jeu.
- Pour une arme façonnée, ces fenêtres montrent **tous les perks possibles** de chaque colonne (les perks **grisés** ne sont pas équipés), et le **perk réellement équipé est toujours présent et coché ✓** dans sa colonne, même si le Manifest ne le liste pas. La simulation fonctionne comme pour les autres armes.
- **Fenêtre de la Forge** : **à droite du nom**, les **quatre icônes** de l'arme (type d'arme, élément, munitions, antichampion, comme dans les fenêtres Détails) ; le bouton **« ← Retour à … »**, quand on vient d'un bouton « Forge », est sur la même ligne que **« ➕ Mettre dans Mon Build »**, à sa gauche, de même hauteur.

### Forge : la Collection des armures (version 0.4.12)

- Dans la Forge, vue **Collection**, choisissez **Armures** (à côté de **Armes**) : toutes les armures du jeu, lues dans le Manifest (la première lecture prend quelques instants). Par défaut, seules celles des **Collections du jeu** sont listées ; le menu « Source » permet aussi « Hors Collections » ou « Tout ».
- Les armures que votre compte **n'a jamais obtenues** sont **grisées** (« jamais obtenue ») ; le filtre « Obtention » les isole.
- Filtres : nom ou **ensemble**, classe, emplacement, rareté, ensemble, source, obtention. Une armure indique son emplacement, sa classe et son **ensemble** ; sa miniature porte l'**image de saison**.
- Ouvrez une armure : son **ensemble** et ses **bonus** (à 2, 4 pièces…), puis ses **emplacements** (archétype, amélioration…) avec **tous les plugs possibles** et leurs **bonus de statistiques**. Les emplacements de **mods** (listes longues) et **cosmétiques** sont repliés : deux cases les affichent.
- C'est une **consultation** : rien n'est simulé ni modifié.

### Forge : les armures (version 0.4.12, première étape)

- Dans la Forge, vue **Inventaire**, choisissez **Armures** (à côté de **Armes**), puis « Charger mon inventaire » : vos armures des trois personnages et du Coffre, que l'on peut filtrer par nom ou ensemble, classe, emplacement, lieu, exotiques.
- Ouvrez une armure : ses **emplacements** (archétype, amélioration, mods, mods d'ajustement…) avec le plug **équipé** (✓) et les plugs **disponibles** sur votre exemplaire. Les emplacements **fixes** (archétype, amélioration, ensemble, perk exotique) et **cosmétiques** (teintures, ornements : masqués par défaut) ne se changent pas.
- Vous pouvez **simuler** un autre **mod** par emplacement : les six **statistiques** montrent l'effet (avant → après). **Rien n'est modifié dans le jeu**, et pour l'instant la simulation **n'influence ni le score ni Mon Build**.
- Depuis la fenêtre « Détails » d'une armure (Mon Inventaire, Coffre, Mon Build), le bouton **« 🔨 Forge : choisir les mods de cette armure »** ouvre la Forge, partie Armures, directement sur cette armure ; **« ← Retour »** ramène à la vue d'origine.
- La simulation est gardée dans l'appli (même mémoire locale que celle des armes) ; « Revenir à l'équipement réel » ou « Effacer les simulations d'armures » la retire (celles des armes ne sont pas touchées).

### Icône de saison

- Les **armes** et les **armures** portent l'**icône de leur saison** : en **haut à gauche de leur vignette**, (l'image de saison du jeu, à sa taille d'origine), dans Mon Inventaire, le Coffre, Mon Build, la liste de la Forge et la Collection ; et **directement à droite du nom** dans les fenêtres **Détails** (Mon Inventaire, Coffre, Mon Build, Forge, Collection). Survolez l'icône d'une fenêtre : elle donne le **nom de la saison** et son numéro. Le Manifest ne les donne pas toujours pour un objet : l'appli les **déduit alors d'autres objets de la même saison** (même image de saison), en arrière-plan quelques instants après le chargement ; sans autre objet de référence, l'infobulle dit « Saison de l'objet ».
- L'image vient du **Manifest** de Bungie, donc les saisons futures apparaissent toutes seules. Un objet qui n'a pas de saison dans le Manifest (anciens objets, certaines exotiques) n'a pas d'icône. Les images, textes et PDF exportés n'affichent pas la saison.

### Le score tient compte de vos perks simulés

- Dès qu'une arme **de Mon Build** a des perks simulés, le **score est calculé avec eux**, **en temps réel** : chaque clic dans la Forge met le score à jour. Pour qu'un perk fasse bouger le score, son texte doit parler d'un **verbe de l'élément de votre build** (par exemple « Blessure solaire » pour un build solaire) : c'est ce que lit le pilier « Effets du Build ». Les **statistiques de l'arme** (stabilité, etc.) ne sont pas recalculées : le score n'utilise pas celles des armes.
- Un **badge « 🔨 simulé »** marque l'arme dans Mon Build, et la mention « 🔨 Score calculé avec des perks simulés » apparaît à côté du score. La simulation est liée à l'**exemplaire** : deux exemplaires de la même arme ont chacun la leur.
- **Ce qui garde vos perks RÉELS** : l'enregistrement du build, le partage, l'export et les Load-outs. **Les images, les textes, les PDF, le fichier d'échange JSON et la sauvegarde complète n'affichent que les perks SÉLECTIONNÉS** (ceux que votre arme porte vraiment) : jamais un perk simulé, ni la liste des perks seulement disponibles ou possibles. Même règle pour les armures (leurs mods équipés). La fenêtre « Détails » de Mon Build marque toujours votre **vrai** roll (✓), jamais un perk simulé.
- **Équiper en jeu** : les perks simulés ne sont **pas** appliqués en jeu. Les confirmations d'équipement le rappellent ; l'arme est équipée avec ses perks réels.
- **Bouton « 🔨 Forge »** : dans la fenêtre **Détails** d'une arme possédée (Mon Inventaire, Coffre, Mon Build), il ouvre la Forge directement sur cette arme, à partir de son roll réel. Un bouton **« ← Retour à … »** en haut de la fenêtre de l'arme (et un bandeau au-dessus des onglets de la Forge) ramène à la vue d'origine, restée telle que vous l'aviez laissée (la fenêtre Détails est toujours ouverte).

## Comprendre le score

> ⚠️ **Ce que le score est, et ce qu'il n'est pas**
>
> Le score évalue la **cohérence théorique** d'un build à partir des données du
> Manifest : les stats s'additionnent-elles vers quelque chose d'utile, les
> verbes d'élément forment-ils une boucle, les bonus de set servent-ils le
> reste ?
>
> Il **ne remplace en aucun cas l'expérimentation en jeu**. Un build noté 95
> peut être désagréable à jouer ; un build noté 60 peut être excellent entre
> vos mains. L'appli ne mesure ni le ressenti, ni votre style de jeu, ni le
> contexte d'une activité précise, ni les interactions que Bungie n'a pas
> documentées. Considérez-le comme un avis de second regard, pas comme un
> verdict.

### Les cinq piliers et leurs poids

Le score global est une moyenne pondérée de cinq piliers. Un sélecteur (**Neutre · PvE Roaming · PvE DPS · PvP**) ajuste le poids de chaque pilier, et le poids de chaque statistique au sein du pilier Statistiques.

**Poids des piliers selon le contexte (%)** — noms et ordre tels qu'affichés dans l'appli :

| Pilier | Ce qu'il mesure | Neutre | Roaming | DPS | PvP |
|---|---|---|---|---|---|
| 1. Doctrine élémentaire | Validité et complétude de la doctrine (conformité, pas qualité) | 10 | 10 | 10 | 10 |
| 2. Armes et Armures | Validité (un seul exotique d'arme et d'armure), bonus de set, couverture anti-champion, cohérence élémentaire | 20 | 20 | 20 | 20 |
| 3. Artefact | Remplissage, cohérence et synergie des perks d'artefact | 15 | 15 | 15 | 10 |
| 4. Effets du Build | Verbes d'élément : sources et payoffs, chaînes, ressources — la vraie cohérence du build | 30 | 35 | 25 | 20 |
| 5. Statistiques | Stats de l'armure, masterwork et fragments ; décisives en DPS et en PvP | 25 | 20 | 30 | 40 |

En roaming, la boucle de gameplay prime (Effets du Build à 35) ; en DPS la fenêtre est courte et la puissance brute décide (Statistiques à 30) ; en PvP les stats et la survie dominent, et l'artefact ne sert presque à rien. Le pilier Doctrine élémentaire ne pèse que 10 % : il vérifie qu'une doctrine est valide et complète, ce qui est de la conformité et non de la qualité — la substance d'une doctrine réside dans les effets qu'elle génère, déjà mesurés par un autre pilier.

### Pondération personnalisée (depuis la v0.2.8)

Les poids ci-dessus restent le réglage par défaut, appelé **« Automatique
(selon le contexte) »**. Dans le bloc « 0. Contexte du build », le bouton
**✏️ Personnaliser…** permet de créer ses propres réglages :

- un poids en pourcentage entier par pilier, **total obligatoirement égal
  à 100 %** (l'enregistrement est refusé sinon) ;
- un **nom** pour le réglage ; un réglage portant le nom d'un réglage
  existant le remplace, pour pouvoir le corriger sans doublon ;
- le réglage enregistré devient **actif** ; le menu « Pondération » permet
  ensuite de passer de l'un à l'autre, ou de revenir en Automatique.

Ce qu'un réglage personnalisé change, et ce qu'il ne change pas :

- il remplace les poids du contexte **dans le score global uniquement** ;
  le tableau des poids et chaque carte de pilier affichent alors les poids
  réellement utilisés ;
- il ne modifie **aucun score de pilier** ;
- le contexte continue de régler **la pondération des statistiques** au
  sein du pilier Statistiques (c'est un autre réglage) ;
- c'est une **préférence globale** (enregistrée dans le stockage local),
  pas une propriété de chaque build : elle s'applique à tout build affiché.

Sans réglage actif, le calcul est strictement identique à avant (vérifié
sur les 4 contextes).

### La classe (Titan/Chasseur/Arcaniste) ne doit PAS influencer le score

Principe de conception : la
classe détermine le **pool d'options disponibles** (quels supers, aspects,
fragments existent pour ce personnage), pas la qualité du build en tant
que telle. Un Chasseur et un Arcaniste avec des choix équivalents en
cohérence doivent obtenir le même score.

Le rôle utile de la classe est la **validation**, pas le scoring : vérifier
qu'un aspect/fragment/super sélectionné existe bien pour la classe choisie,
et signaler une incohérence sinon. Aucune classe n'est sélectionnée par
défaut — un message invite à en choisir une avant de construire un build.

---

## Télécharger les Manifests FR et EN sur votre PC

L'appli télécharge déjà le Manifest toute seule, mais elle le garde dans le
navigateur (IndexedDB), invisible et difficile à inspecter. Ce script en pose
une copie sur le disque, en vrais fichiers SQLite :

```bash
node scripts/telecharger-manifest.mjs
```

**Prérequis** : `npm install` déjà fait (le script utilise `fflate`, déjà dans
les dépendances — rien de plus à installer) et un `.env.local` contenant votre
`VITE_BUNGIE_API_KEY`.

**Résultat** : un dossier `manifest-local/` avec `manifest-fr.sqlite`,
`manifest-en.sqlite` et `version.txt`.

**À quoi ça sert** : garder la sauvegarde d'une version précise du Manifest,
explorer les tables à la main (avec DB Browser for SQLite, gratuit), et
surtout comparer les textes FR et EN côte à côte quand une correspondance de
mot-clé pose problème — exactement le type de bug rencontré sur les types
d'armes ("Pistolet" vs "Revolver", "Lance-grenades" identique pour deux armes
différentes). Une requête SQL directe sur ces fichiers donne la réponse en
quelques secondes, là où il fallait jusqu'ici passer par un aller-retour de
diagnostic dans l'appli.

Comptez 100 à 200 Mo par langue, et quelques minutes de téléchargement.

---

## Loadouts : où sont-ils enregistrés ?

Les loadouts (builds sauvegardés, panneau latéral droit) sont stockés dans le
**`localStorage` du navigateur**, sur votre machine. Rien n'est envoyé ni à
Bungie ni ailleurs.

**Ce que ça implique concrètement :**

| | |
|---|---|
| ✅ | Fonctionne hors ligne, instantané, aucune dépendance à l'API Bungie |
| ✅ | Aucun risque de retomber sur les erreurs 500/401 des loadouts Bungie |
| ⚠️ | **Liés au navigateur, pas au compte** : ils ne suivent pas d'un PC à l'autre |
| ⚠️ | Chaque navigateur a ses propres loadouts (Chrome ≠ Firefox) |
| ⚠️ | **Vider les données du site les efface définitivement** |
| ⚠️ | Le mode navigation privée les perd à la fermeture |

D'où le bouton **Exporter** du panneau : il produit un fichier `.json` à
conserver, réimportable ensuite (le bouton **Importer** ajoute aux loadouts
existants plutôt que de les remplacer, pour qu'un import malheureux n'efface
rien).

📁 Un dossier **`builds/`** est prévu à cet effet dans le projet (voir
`builds/LISEZ-MOI.md`). Il n'est pas rempli automatiquement : une page web ne
peut pas choisir où elle écrit, l'export part donc dans vos téléchargements et
c'est à vous de déplacer le fichier ici.

### Pour que les loadouts ne soient plus seulement locaux

Trois approches possibles, de la plus simple à la plus lourde :

1. **Fichier partagé (aucun serveur)** — export/import manuel vers un dossier
   synchronisé (OneDrive, Dropbox, Google Drive). Ça marche déjà aujourd'hui,
   c'est juste manuel. Limite : pas de synchronisation automatique, risque de
   conflit si on modifie depuis deux PC.

2. **Un vrai backend** — il faudrait : un serveur (Node/Python) hébergé
   quelque part, une base de données, un système de comptes pour savoir à qui
   appartient quel loadout, et une gestion de l'authentification. C'est le
   changement de nature le plus important : l'appli cesse d'être purement
   locale, ce qui implique un hébergement à payer/maintenir, et la
   responsabilité de données stockées pour d'autres personnes.

3. **Stockage côté Bungie** — l'API expose des loadouts natifs. Ce serait
   l'idéal (synchronisé avec le compte, visible en jeu), mais c'est
   précisément ce qui échouait en 500/401 lors des tests, et le format Bungie
   ne couvre pas forcément tout ce qu'on sauvegarde ici (notre loadout inclut
   la doctrine complète, l'artefact, etc.).

**Recommandation** : rester sur le local + export tant que l'appli est un
outil personnel. L'option 2 ne se justifie que si plusieurs personnes doivent
partager des loadouts en ligne.

---

## Crédits et données externes

- **Destiny 2, son API et ses icônes** : Bungie (https://www.bungie.net).
- **Destiny Item Manager (DIM)** : export des loadouts via `api.destinyitemmanager.com`.
- **d2-additional-info** (via `api.github.com`) : vérification de version des données supplémentaires.
- **Clarity** (⚠️ ajouté le 30/11/2026) : les encarts « Community Research — Clarity » des fenêtres d'armes affichent les **descriptions détaillées des perks (chiffres réels testés)** issues de la base [Live-Clarity-Database](https://github.com/Database-Clarity/Live-Clarity-Database) ([d2clarity.com](https://d2clarity.com)), en **anglais tel quel**, avec leur crédit et leurs liens à chaque encart, comme l'exigent [leurs conditions](https://d2clarity.com/partnerships) (crédit « Clarity », lien vers leur site et leur Discord pour signaler une erreur, contenu non modifié). L'appli lit leur `versions.json` au démarrage et ne retélécharge leur base (~2 Mo) que si elle a changé ; une copie est gardée en cache local — **hors ligne, la dernière copie sert**. Tant que l'appli compte moins de 150 utilisateurs potentiels, aucun partenariat n'est requis ; au-delà, nous contacterons leur Discord (partenariat gratuit).
