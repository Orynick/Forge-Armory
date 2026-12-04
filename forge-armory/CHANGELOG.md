# CHANGELOG — Forge Armory

> **Ce fichier est désormais un changelog orienté utilisateur.**
> L'historique complet et détaillé du développement (DEVLOG) se trouve dans [`DEVLOG.md`](DEVLOG.md).

## v0.8.0 — à paraître (chantier `draft-stats-arme`, lots 1–4 livrés sur la branche : statistiques des armes, recherche par perks, descriptions Clarity)

- **Statistiques des armes affichées telles que le jeu les donne** : dans la fenêtre « Détails » d'une arme possédée (Mon Inventaire, Coffre, Mon Build) et dans la fenêtre Forge de l'appli, un bloc « Statistiques » **repliable, replié par défaut**, affiche les vraies valeurs du jeu (Impact, Portée, Stabilité, Maniement, Rechargement…), lues chez Bungie avec l'inventaire (composant 304, aucune requête de plus). Barres + chiffres, comme les statistiques du personnage ; les statistiques que le jeu affiche en chiffre seul (cadence de tir, taille du chargeur…) n'ont pas de barre ; le **tableau en deux parties** met à **gauche** UNIQUEMENT 5 lignes principales (impact ou rayon de souffle ; portée ou vélocité/vitesse de coup/précision ; stabilité ou résistance de la garde ; maniement ou endurance de la garde/vitesse de charge/persistance ; rechargement ou vitesse de charge), et à **droite** toutes les autres statistiques (cadence de tir, taille du chargeur, aide à la visée, zoom, efficacité en l'air, direction du recul…), sans titre — la répartition est arbitraire, certaines de ces statistiques sont affichées en jeu ; **les statistiques à zéro ne sont pas affichées**. Rappel : les statistiques d'une arme ne se modifient que par ses perks, mods et pièce maîtresse — jamais de « +/− » directs. Une arme sans données affiche « Statistiques non disponibles pour cet exemplaire » (jamais de zéros inventés). Aucun effet sur le score, rien dans les exports ni dans les builds enregistrés.
- **Statistiques simulées selon les perks** (Forge et fenêtres « Détails », quand une simulation est active sur l'arme) : le bloc « Statistiques » affiche **réel → simulé (±écart)** — la barre suit la valeur simulée, hausse en vert, baisse en orangé, comme les statistiques du personnage. Sont comptés : canon/viseur, chargeur, perks à bonus permanent, pièce maîtresse, mod d'arme ; **les bonus conditionnels (ex. Frénésie) ne changent aucune barre**. Au survol d'une perk, l'infobulle indique l'écart qu'elle apporterait (ex. « Portée +9, Stabilité +5 »). Contrôle de vérité : le calcul de l'appli est comparé aux vraies valeurs du jeu, un repère « ≈ » signale tout écart. Aucun effet sur le score, rien dans les exports.
- **Recherche d'armes par plusieurs perks** (Forge, vue Collection et vue Inventaire) : un champ « Perks » sous la barre de recherche, avec suggestions (noms du jeu, à partir de 2 lettres) ; chaque perk choisie devient une étiquette supprimable (4 max). Recherche en « ET » : « Frénésie + perk B » = les armes qui peuvent porter les deux. Case « Dans des colonnes différentes » (cochée par défaut) : les perks doivent pouvoir sortir ensemble sur un même exemplaire. Dans l'Inventaire, case « perks tirées » (par défaut) pour chercher parmi les perks réellement sur vos exemplaires. Les perks recherchées sont surlignées dans la fenêtre de l'arme ouverte depuis un résultat. L'index des perks possibles se prépare par morceaux au premier usage (progression affichée), puis est instantané.
- **Descriptions détaillées des perks (chiffres réels) via Clarity** : dans les fenêtres d'armes (Forge, Détails, Collection) et dans l'infobulle de chaque perk, **sous le texte du jeu**, un encart repliable « Community Research — Clarity » affiche la description détaillée de la perk en anglais, telle quelle, quand Clarity la connaît — par ex. Rampage « 10%|21%|33.1% damage increase at 1|2|3 Stacks », avec les valeurs PvE/PvP séparées et la flèche 👅 des versions améliorées. À côté de chaque encart, le crédit exigé par leurs conditions : « Données : Clarity » avec liens vers [d2clarity.com](https://d2clarity.com) et leur Discord (signaler une erreur). L'appli lit `versions.json` de Clarity au démarrage et ne retélécharge la base (~2 Mo) que si elle a changé ; une copie est gardée en cache local et, hors ligne, la dernière copie sert. Affichage seul : aucun effet sur le score, rien dans les exports ni dans les builds enregistrés. Au-delà de 150 utilisateurs potentiels, un partenariat (gratuit) sera demandé à Clarity.

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.7.1 — 19/11/2026 — correctifs de sécurité

- **Mise à jour de sécurité du moteur embarqué** : Chromium/V8/Skia mis à jour via Electron 45.0.0 → 45.3.4 (correctifs d'octobre-novembre, dont une faille critique CVE-2026-76024 et le correctif « Brotli » de Node2Shell/CVE-2026-111497). Aucun changement visible — pas d'auto-update : **installez cette version par-dessus l'ancienne** (même dossier d'installation, remplacement automatique). Seul cas où une désinstallation manuelle d'abord est utile : si vous aviez changé le dossier d'installation lors d'une précédente installation (sinon deux copies cohabiteraient).
- Aucune autre nouveauté : ni fonctionnalité, ni réglage, ni données. Seule la coquille (Electron/Chromium) et trois dépendances discrètes (routeur, SQL côté Web, outil de fabrication) changent.
- **Correctif du 23/11/2026** : l'installateur initialement publié avec cette version avait été fabriqué sans les réglages Bungie (variables de build absentes à la fabrication) et affichait au lancement un écran « Configuration incomplète ». **L'exe a été remplacé le 23/11** (même nom de fichier) : réinstallez par-dessus, tout fonctionne normalement.

## v0.7.2 — à paraître (chantier mobile-phase-0)

- **Manifest en français seul sur téléphone** : sur un appareil détecté comme téléphone (Chrome ou Firefox sur Android), le bouton « Charger le Manifest » télécharge **uniquement le français** (environ 100 Mo, au lieu de 200). Au démarrage suivant, le français est rechargé automatiquement depuis le cache, sans exiger l'anglais ; une nouvelle version publiée par Bungie est retéléchargée automatiquement, comme sur PC. L'anglais n'est plus jamais téléchargé ni proposé sur téléphone (la recherche y reste en français) ; **sur PC, rien ne change** (FR + EN).
- **Connexion durcie dans le navigateur** : un code de vérification introuvable au retour de Bungie **refuse** désormais la connexion dans le navigateur (site et `npm run dev`), comme il le refusait déjà dans le logiciel installé. Effet de bord : terminer une connexion commencée dans un autre onglet échoue (relancez la connexion).
- **Diagnostic mobile (mode diagnostic uniquement)** : dans le bloc Manifest, un relevé de mesure affiche la détection téléphone, la largeur d'écran, la mémoire annoncée, le stockage utilisé/disponible et sa persistance, la durée de chaque étape du dernier chargement (téléchargement, décompression, ouverture, indexation), et un bouton « Copier » pour coller le relevé dans la conversation.

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.7.0 — 14/11/2026

- **Version en ligne publique** : [forge-armory.orynick.fr](https://forge-armory.orynick.fr) — même application que le logiciel installable, dans le navigateur.
- **Bouton « Télécharger l'application »** (version en ligne uniquement) : en bas de la carte « Connexion à Bungie », il mène à la page des versions de l'application Windows. Il n'apparaît que sur le site — jamais dans le logiciel installé.
- **Avertissement « cache du navigateur »** (version en ligne uniquement) : un bandeau en haut du panneau « Loadouts » rappelle que les builds sauvegardés vivent dans le cache du navigateur et ne suivent pas votre compte Bungie — avec un raccourci « ⬇ Exporter en JSON » (réimportable ici ou dans l'application installée) et une coche « Ne plus afficher ».
- **Scoring** : un build absolument vide affiche désormais 0/100 sur les piliers « Armes et Armures » et « Effets du Build » (au lieu de scores résiduels).
- **Équipement en jeu** : la confirmation « Équiper tout » distingue désormais les armes à perks simulées ET les armures à mods simulés (avant : seules les armes étaient signalées).
- Outils de diagnostic réservés au compte du propriétaire (site et application) ; correctifs de robustesse (simulation : le tableau des armes n'est recopié que si une simulation existe).

## v0.6.1 — 05/11/2026

- **Simulation des statistiques dans « Mon Build »** : boutons −/+ sur chaque barre de stats (pas de 5, total plafonné à 200) pour simuler des mods ou un masterwork EN PLUS de votre équipement réel. Le bloc « Statistiques » du scoring reste en lecture seule. Badge « 🔨 simulé » sur les barres ajustées et à côté du score global quand une simulation est active ; les sauvegardes concernées sont marquées « simulé » (badge 🔨 dans la liste Load-outs ET dans l'infographie PNG/PDF exportée).
- **Bouton « Recommandation »** sous les stats de « Mon Build » (visible uniquement quand une simulation de stats est active) : recommande l'**archétype d'armure** à chercher (statistique primaire +30, secondaire +25) pour atteindre les stats visées.
- **Optimiseur de build** : bouton « ⚙️ Optimiser le build » dans « Mon Build », ouvrant une page dédiée qui parcourt tout votre compte (coffre + personnages) et propose les meilleurs **ensembles d'armures par paliers (T)**, avec minimums de stats, ordre de priorité, choix de l'exotique et hypothèse de masterwork. « Enregistrer comme build simulé » : le build proposé est sauvegardé marqué « simulé » ; **le build courant n'est jamais modifié**.
- Le bouton « Optimiseur » de la Forge (optimiseur d'armures, v0.5.7) est inchangé ; les deux boutons coexistent dans « Mon Build ».

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.6.0 — 04/11/2026

- **« Appliquer en jeu » — LA Forge écrit vraiment chez Bungie** : les perks et mods que vous simulez peuvent désormais être **appliqués réellement sur votre compte Destiny 2**, pièce par pièce. Première fonctionnalité d'écriture de l'appli — d'où le passage de palier 0.5.7 → 0.6.0.
- **Où le trouver** : le **bouton plaque « Appliquer en jeu »** dans la pop-up « Détails » (armes et armures, où que vous l'ouvriez), et l'**icône seule** dans les cartes de la Forge. Il n'apparaît **que si votre simulation diffère de l'état réel** de l'objet.
- **Avant d'écrire, tout est montré** : un écran de confirmation liste chaque prise (plug actuel → plug visé) et vous rappelle que les changements s'appliquent à votre compte Destiny 2.
- **En sécurité** : une prise à la fois, arrêt au **premier refus du jeu** (le message exact de Bungie s'affiche, rien n'est annulé en silence), relance possible des prises restantes uniquement. Après un succès complet, la simulation locale est effacée : le réel a remplacé la simulation.
- **Couvre les mods d'armure ET les perks d'armes** (version améliorée comprise), **objets du Coffre inclus**. Personnage en espace social, en orbite ou hors ligne requis par le jeu.
- **Nouveaux visuels de la charte** : bouton « Appliquer en jeu » et son icône (archive `forge-armory-app-assets`).

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.5.7 — 01/11/2026

- **La Forge s'habille à la charte graphique** : la barre de la Forge compte désormais CINQ boutons stylisés — Collection, Inventaire, puis Armes, Armures et **Optimisation** (nouveau, à droite, derrière un séparateur) — tous à la même hauteur.
- **Nouvelle partie « Optimisation »** : un optimiseur de statistiques d'armure dans la Forge (six objectifs réglables, simulation des mods, énergie, ajout des pièces à Mon Build). Un bouton « Optimiseur » apparaît aussi dans Mon Build, juste sous le cadre « Statistiques ».
- **Une seule fenêtre « Détails » partout** : que la pièce vienne de la Collection, de l'Inventaire, de Mon Build ou de la Forge, la pop-up est identique — mêmes sections, même ordre, même largeur (lore, source, ensemble, actions, simulation…).
- **Sept boutons d'action de la charte** (plaques Forge, tous à la même hauteur, qui suit le zoom de la fenêtre) : « Retour », « Mettre dans Mon Build », « Lire le Lore », « Actualisation de l'inventaire », « Forge : choisir les mods », et « Modifier » ↔ « Fermer » (la bascule se fait sans aucun décalage). Le bouton « Actualisation de l'inventaire » remplace aussi l'ancien « Recharger mon inventaire » dans la partie Armures de la Forge.
- **Pop-up Détails des armures** : la simulation des mods couvre désormais **tous les emplacements modifiables** (statistique, ajustements, mods cumulables, autres) ; seuls les emplacements fixes (archétype, amélioration, bonus d'ensemble, perk exotique) restent en lecture seule en dessous.
- **Documentation** : point d'avancement publié dans `documentation/suivi/POINT-AVANCEMENT-2026-10-30.md`.

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.5.6 — 28/10/2026

- **Forge des armures, étape 2 — la simulation des mods d'armure est terminée** : vous pouvez modifier les mods d'une armure **directement dans la pop-up « Détails »** (Mon Inventaire, Coffre et Mon Build), sans passer par la fenêtre Forge. Le **score et Mon Build réagissent en temps réel** : les statistiques de l'armure sont recalculées avec les mods simulés, et le bandeau « Score calculé avec des mods d'armure simulés » s'affiche à côté du score.
- **Budget d'énergie** : la simulation affiche une **jauge d'énergie** (coût de chaque mod / capacité de la pièce). Une simulation qui **dépasse l'énergie** de l'armure n'est pas réalisable en jeu : le score l'ignore et un avertissement vous le signale (badge dans Mon Build, bandeau sur la page principale).
- **Score réel → simulé** : à côté du score global, l'appli affiche la **comparaison** « réel → simulé (+N) » avec les piliers et les statistiques qui changent ; dans Mon Build, le delta des statistiques totales s'affiche à côté de chaque statistique (« Santé 5 (+5) »). Dans le bloc « Effets du Build », l'origine d'un verbe venant d'un perk **simulé** porte un badge « 🔨 simulé ».
- **Ajustement** : la statistique « + » propre à une armure légendaire est marquée du symbole **⇅** (en vert, devant le nom) partout où les six statistiques d'une armure s'affichent (sauf la Collection) ; la simulation permet de choisir l'ajustement (rien / équilibré / directionnel).
- **Interface allégée** : la fenêtre de simulation des mods est un **composant unique et compact** (résumé + « Modifier »), identique dans les trois pop-ups Détails et dans la Forge ; les statistiques s'affichent sur 2 lignes de 3, sans total.
- **Rien n'est modifié en jeu** : la simulation reste locale. L'enregistrement, le partage, l'export et l'équipement gardent vos mods réels.

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.5.5 — 24/10/2026

- **Livraison de l'audit du 23/10** (double audit Vibe + Opus 5.5, validé par les tests post-audit) : correctifs de scoring (Pilier 5 non plafonné, build vide honnête, pénalité des slots d'armes vides, détection « Radiance »), robustesse (bloc HMR mort supprimé, debounce annulé), code mort supprimé (icônes fantômes, 11 diagnostics archivés…), doublons centralisés (libellés de stats, normalisation de recherche, nommage de fichiers export, échappement HTML…).
- **Correctif** : le contenu du courrier (postmaster) n'apparaissait pas dans « Mon Inventaire » (point 5.8 des tests post-audit, non testable tant que le courrier n'était pas affiché). Les objets en attente y sont maintenant listés dans leur propre section « 📨 Courrier », et le bouton « Transférer vers » y est grisé avec l'explication : un objet au courrier ne se déplace pas d'ici (il faut d'abord le récupérer en jeu). L'équipement d'un objet au courrier reste refusé avec le même message.

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.5.4 — 23/10/2026

- **Correctif** : le chargement du Manifest ne fonctionnait plus dans le logiciel installé (bouton « charger le Manifest (FR+EN) » sans effet, `CompileError: WebAssembly.instantiate()` dans la console) : la politique de sécurité (CSP) bloquait la compilation WebAssembly de SQLite. Corrigé.

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.5.3 — 23/10/2026

- **Correctif** : la connexion à Bungie ne répondait plus après le clic sur la plateforme (Steam, PlayStation, Xbox, Google, Epic…) : la fenêtre de connexion restait blanche. Corrigé.

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.5.2 — 23/10/2026

- **Page Accomplissements finalisée** : les sceaux s'affichent en cartes (plusieurs par ligne), validée par les tests utilisateur — le chantier « Triomphes par sceau » est complet.
- **Nouveau logo** : l'en-tête, l'icône Windows et les favicons utilisent désormais le logo à cristaux cyan (identité visuelle du 19/10/2026).

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.5.1 — 23/10/2026

- **Legendarium** : bibliothèque de Lore complète (Grimoire D1, Légendes D2, armes, armures, cosmétiques) avec export infographique PNG.
- **Page Carrière** : statistiques du compte (temps de jeu + 74+ stats traduites en français).
- **Page Accomplissements** : tous les Triomphes du compte, groupés par sceau (obtenus et à obtenir), avec recherche avancée.
- **Stack technique à jour** : Vite 7, React 19, React Router 7, Electron 45. **0 vulnérabilité.**

→ Détails complets : [DEVLOG.md](DEVLOG.md)

## v0.5.0 — 22/10/2026

- **Legendarium** livré : bibliothèque de Lore en lecture passive (Grimoire D1 hors-ligne, Légendes D2, armes, armures, cosmétiques), recherche avancée, parcours inverse, export infographique PNG.

→ Détails complets : [DEVLOG.md](DEVLOG.md)

---

*Historique complet du développement (avant v0.5.1) : [`DEVLOG.md`](DEVLOG.md)*
