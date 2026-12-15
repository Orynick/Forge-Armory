# SPEC — ergonomie-lot-a

**Date :** 2026-12-12 (A13 ajouté le 2026-12-14)
**Statut :** brouillon → validée (Ory verrouille les décisions) — ce document fait foi une fois validée ; toute divergence doit être signalée **avant** codage.
**Branches :** branche d'intégration `draft-ergonomie` (créée le 12/12/2026 depuis `main` après la fusion de A0 et A0bis). Chaque sous-lot à partir de A1 a sa branche (`draft-ergo-a1-vouvoiement`, …, noms exacts en §2), **partie de `draft-ergonomie` à jour**, et sa PR **vers `draft-ergonomie`**. Une seule PR finale `draft-ergonomie` → `main` à la fin du lot, après la recette (A-TESTER) d'Ory. Aucun code tant que la spec n'est pas validée (Article VI).
**Version de l'appli à la rédaction :** 0.8.0 (commit `43067c8` de `main`, 10/12/2026)
**Version visée :** 0.9.0 (proposée ; la validation de cette spec la confirme). Justification à écrire dans le DEVLOG à la livraison : changements visibles sur tout le site et le `.exe`, plus une nouvelle porte de CI.
**Codeur :** Vibe (Mistral Large 4). **Relecture et recette :** Ory.
**Références :** audit ergonomique (canvas « Forge Armory — audit ergonomique », planches 4 Constats, 6 Feuille de route, 9 Plan anti-régression, 10 Codes, 16 Perks), décisions d'Ory du 11/12/2026.

---

## 0. Mode d'emploi pour le codeur (à lire en premier)

1. **Ordre imposé.** Les sous-lots se codent et se fusionnent **dans l'ordre A0 → A0bis → A1 → … → A12 → A13** (A13, ajouté le 14/12/2026 après la recette ; A0 et A0bis sont dans `main` depuis le 12/12/2026). Chaque sous-lot = une branche partie de `draft-ergonomie` = une PR vers `draft-ergonomie`, fusionnée avant d'ouvrir la suivante. Ne jamais mélanger deux sous-lots dans une PR. Si `main` reçoit d'autres changements pendant le lot, les ramener dans `draft-ergonomie` par une PR « Mise à jour depuis main » séparée, jamais au milieu d'un sous-lot.
2. **Les numéros de ligne sont indicatifs** (état du commit `43067c8`). Retrouvez chaque point par le **texte cité**, pas par le numéro. Si un texte cité est introuvable ou différent, **arrêtez-vous et signalez-le dans la PR** : ne devinez pas.
3. **Texte exact.** Toutes les phrases entre guillemets « … » ou dans des blocs de code sont à reprendre **au caractère près** (accents, espaces insécables avant « : ; ? ! » non exigées — utilisez une espace normale comme le reste de l'appli, apostrophe droite `'` comme le reste du code).
4. **Hors périmètre = interdit.** Un fichier qui n'est pas listé dans le sous-lot ne se touche pas. Si c'est indispensable, justifiez-le par écrit dans la PR (Article V).
5. **Tests.** Un test existant ne se modifie **que** dans les cas listés par le sous-lot (texte ou valeur volontairement changés). Ne jamais affaiblir une assertion pour la faire passer. Un test qui casse pour une autre raison = un bug à corriger dans le code, ou une question à poser.
6. **Commentaires.** Gardez la convention du dépôt : commentaire `FR : ⚠️ CHANGÉ (JJ/MM/2026, ergonomie lot A, Ax) - …` / `EN: …` sur chaque changement non évident. Ne supprimez pas les commentaires historiques existants.
7. **Site et `.exe`.** Tout le lot passe par le code React commun : aucune différence de comportement entre le site et l'application installée, sauf celles déjà existantes (connexion web par redirection, connexion bureau par fenêtre).
8. **Bloquez-vous plutôt que d'improviser** sur tout ce qui est marqué `[À CLARIFIER]` (il n'en reste qu'un, en §8, sans effet sur le codage).

## 1. Objectif

Rendre l'appli plus claire et plus sûre à l'usage **sans changer sa structure** : un même ton (« vous »), plus de mots de développeur, des messages de prérequis qui proposent le bouton qui règle le problème, la Forge qui charge l'inventaire toute seule, des textes lisibles, des fenêtres utilisables au clavier, et un filet de tests d'interface qui protège le lot B.

> Contexte : audit ergonomique du 10–11/12/2026 (Bastien & Scapin, Nielsen, ISO 9241-110, WCAG 2.2 AA), décisions d'Ory du 11/12. Le lot A regroupe les retouches qui ne déplacent aucun bloc ; le panneau Résultat, la barre « Prêt », l'inventaire partagé, la recherche unique, l'optimiseur fusionné et l'espace « Compte » sont dans les lots B et C.

## 2. Vue d'ensemble des sous-lots

| Sous-lot | Branche | Contenu | Fichiers `src/` touchés |
|---|---|---|---|
| A0 | `draft-ergo-a0-filet` | CI : libellé, porte de tests d'interface avant chaque `.exe` (scripts verts), script d'interface, Article IX | aucun |
| A0bis | `draft-ergo-a0bis-tests-ui` | Remise à niveau des scripts d'interface rouges sur GitHub | aucun |
| A0ter | `draft-ergo-a0ter-appliquer-armes` | Bug : « Appliquer en jeu » absent de Détails (armes, Forge) | InventaireArmes |
| A1 | `draft-ergo-a1-vouvoiement` | Vouvoiement partout + test qui l'impose | 6 composants |
| A2 | `draft-ergo-a2-mots-dev` | Mots de développeur visibles | 5 composants |
| A3 | `draft-ergo-a3-prerequis` | Messages de prérequis avec bouton, « patientez » pendant le Manifest | 1 nouveau + 15 composants + DashboardPage |
| A4 | `draft-ergo-a4-forge-auto` | Forge : inventaire chargé tout seul (Armes, Armures) | PageForge, InventaireArmes, InventaireArmures |
| A5 | `draft-ergo-a5-souhaits` | Souhaits : erreur visible, débordement, numérotation | Souhaits |
| A6 | `draft-ergo-a6-simulation` | « Voir les simulations » / « Revenir au réel » près du score | DashboardPage, PageForge, InventaireArmes, InventaireArmures |
| A7 | `draft-ergo-a7-emplacements` | Emplacements vides écrits en clair | DashboardPage |
| A8 | `draft-ergo-a8-clavier` | Fenêtres au clavier, vrais noms pour les lecteurs d'écran | 1 nouveau (lib) + 5 composants + DashboardPage |
| A9 | `draft-ergo-a9-solo` | Retrait de l'affichage du tiroir « Solo sans mourir » | DashboardPage |
| A10 | `draft-ergo-a10-diagnostics` | Ménage du mode diagnostic | diagnosticsArchives |
| A11 | `draft-ergo-a11-lisibilite` | Tailles minimales, gris lisible, cibles de 24 px | composants, pages, CSS |
| A12 | `draft-ergo-a12-parcours` | 5 parcours d'interface à chaque envoi sur GitHub | aucun (tests + CI) |
| A13 | `draft-ergo-a13-correctifs-recette` | Correctifs de la recette du 14/12 : icône officielle et nom dans les textes d'artefact, titre du tiroir, cibles oubliées, badge des stats | RenduTextePerk, SelecteurArtefact, artefacts (données), PanneauLoadouts, Bibliotheque, SelecteurInventaire, InventaireArmes, InventaireArmures, SelecteurIconeLoadout, InterrupteurModeDiagnostic, ResumeBuild |

A11 est volontairement placé en fin de lot : c'est le diff le plus large et le plus mécanique ; il serait sinon en conflit avec tous les autres.

---

## 3. Comportement attendu, sous-lot par sous-lot

### A0 — Filet et CI

**A0.1 Libellé de la CI.** Dans `.github/workflows/ci.yml`, l'étape `name: npm run test:logique (63 suites)` devient `name: npm run test:logique (toutes les suites de tests/logique)`. Le script `scripts/test-logique.mjs` lance déjà tous les fichiers `tests/logique/*.test.ts(x)` : rien d'autre ne change dans ce fichier.

**A0.2 Script d'interface seul.** Créer `forge-armory/tests/lancer-interface.mjs` : même code que la seconde boucle de `tests/lancer-tout.mjs` (construction de `tests/ui/entree-<nom>.tsx` si elle existe, puis `python3 tests/ui/<nom>.py`), même résumé final, même code de sortie (0 si tout passe, 1 sinon). Il accepte un argument facultatif : une liste de noms séparés par des virgules (`node tests/lancer-interface.mjs parcours-connexion,parcours-arme`) ; sans argument, il lance les 28 scripts (et ceux ajoutés plus tard). `tests/lancer-tout.mjs` n'est pas modifié.

**A0.3 Porte avant chaque `.exe`.** Dans `.github/workflows/release.yml`, ajouter un job `tests-interface` (`runs-on: ubuntu-latest`, `working-directory: forge-armory`) avec les étapes : checkout, Node 24.22.3 avec cache npm (comme `ci.yml`), `npm ci`, Python 3.12 (`actions/setup-python@v5`), `pip install playwright`, `python -m playwright install --with-deps chromium`, puis `node tests/lancer-interface.mjs`. Le job existant `build-release` reçoit `needs: tests-interface` : **si un script d'interface échoue, aucune version n'est publiée.** Le job porte la même condition `if: startsWith(github.ref_name, 'v')`.
- Les scripts trouvent Chromium seuls (ils lisent `CHROME_PATH`, sinon le Chromium de Playwright) : ne pas définir `CHROME_PATH` dans le job.
- Ne pas toucher aux étapes existantes de `build-release` (variables Bungie, build, NSIS, archive).

**A0.4 Premier passage en CI.** Ne **jamais** lancer `Release Windows` à la main pour tester (il fabriquerait une vraie version). À la place, la PR A0 contient un commit **temporaire** qui ajoute à `ci.yml` un job identique à `tests-interface` ; quand il est vert, un second commit le retire. Les deux exécutions sont liées dans la description de la PR. Si un script échoue **seulement en CI** (environnement), ne modifiez pas ses assertions : listez-le dans la PR avec le message d'erreur, Ory décide.

**A0.4 bis — Résultat du premier passage (run #854, PR #63) et décision d'Ory du 12/12/2026 (option A).** Le job d'essai est rouge : les scripts de `tests/ui/` n'avaient jamais tourné sur GitHub et plusieurs ont pris du retard sur l'appli. En conséquence :
- **Porte partielle.** Nouveau fichier `forge-armory/tests/ui/PORTE-RELEASE.txt` : un nom de script par ligne (sans `.py`), lignes vides et lignes commençant par `#` ignorées. Il contient **uniquement les scripts verts dans le run GitHub**. `lancer-interface.mjs` accepte `--liste <fichier>` (lit les noms dans ce fichier) en plus de la liste séparée par des virgules ; un nom absent de `tests/ui/` fait échouer le lanceur avec un message clair. Le job `tests-interface` de `release.yml` lance `node tests/lancer-interface.mjs --liste tests/ui/PORTE-RELEASE.txt`.
- **Correctif du lanceur.** Quand un script plante sans afficher « N/N contrôles réussis », `ok` et `total` valent `0` (et non `undefined`) : le résumé ne doit plus afficher « NaN/NaN ». Même correction dans `tests/lancer-tout.mjs` (une ligne, même cause).
- **Inventaire dans la PR #63.** Tableau de tous les scripts : nom, résultat GitHub (✅/❌, N/M), et pour chaque ❌ la première assertion en échec (copiée du journal) et une **catégorie** : `obsolète` (le test attend un ancien texte ou une ancienne organisation de la page, l'appli est correcte), `bug` (l'appli fait mal ce que le test vérifie), `environnement` (fichier absent du dépôt, police, bibliothèque système, accès réseau). **Aucune assertion n'est modifiée dans A0.**
- **Sous-lot A0bis** (`draft-ergo-a0bis-tests-ui`, après la fusion de A0, avant A1) : remise à niveau des scripts ❌, un par un. `obsolète` : l'assertion suit l'appli actuelle, avec la ligne du tableau en justification ; `environnement` : correction dans le script ou le workflow, sans affaiblir le contrôle (un contrôle impossible en CI est sauté **seulement en CI**, avec la raison affichée, jamais supprimé) ; `bug` : **pas de correction dans A0bis**, Ory décide. Chaque script redevenu vert est ajouté à `PORTE-RELEASE.txt`. A0bis ne touche à aucun fichier de `src/`.
  Règles complémentaires (décision d'Ory du 12/12/2026, « corriger tout ce qui doit l'être ») :
  - **But : les 28 scripts dans `PORTE-RELEASE.txt`** à la fin d'A0bis. Un script qui ne peut pas y entrer est listé dans la PR avec la raison, et Ory décide.
  - **Preuve pour chaque assertion `obsolète`** : citer le commit de `main` qui a changé l'appli à cet endroit (`git log -S "<ancien texte>" -- src/` ou `git log -L`), avec sa date et son message. **Sans commit trouvé, le cas devient `bug`.**
  - **Catégories `script invalide` et `faux module périmé`** : on répare le script ou le faux module de `tests/ui/faux/` pour qu'il fasse ce qu'il était censé faire, sans retirer de contrôle.
  - **Environnement** : ajouter `pillow numpy opencv-python-headless` à l'étape pip des deux workflows (même ligne que `playwright`). Si un script lit un fichier absent du dépôt, le chercher dans l'historique (`git log --all -- <chemin>`) ; s'il n'a jamais été versionné, le contrôle est sauté en CI avec la raison affichée, et la PR le signale.
  - **`.gitignore`** : ajouter `__pycache__/`.
  - **Bugs de l'appli trouvés en chemin** : pas corrigés dans A0bis. Chaque bug est décrit dans la PR (script, assertion, comportement attendu, comportement réel) ; Ory décide de le corriger dans un sous-lot dédié `A0ter` (une PR par bug, avec son test) ou plus tard.
  - Une PR A0bis peut être découpée en plusieurs PR si elle dépasse une dizaine de scripts, pour rester relisible.

**A0ter — Bug « Appliquer en jeu » absent de la fenêtre Détails des armes de la Forge** (constaté par Ory sur le site le 12/12/2026, signalé par Vibe comme besoin de testabilité de A12).
- **Cause :** `InventaireArmes.tsx` ouvre `FenetreDetailsPiece` sans lui passer `membership` ni `onAppliqueEnJeu`. Les trois autres endroits qui ouvrent cette fenêtre les passent (`InventaireArmures.tsx`, `ResumeBuild.tsx`, `SelecteurInventaire.tsx`). Or `AppliquerEnJeu.tsx` (03/11/2026) rappelle la demande d'Ory : « le bouton devrait apparaître dans la carte ainsi que dans la pop-up Détails, peu importe d'où elle est ouverte ».
- **Correction :** dans `InventaireArmes.tsx`, ajouter `membership={membership} onAppliqueEnJeu={charger}` à `<FenetreDetailsPiece … />`, exactement comme dans `InventaireArmures.tsx`. Rien d'autre.
- **Test :** dans `tests/ui/forge-inventaire.py`, nouveau contrôle : Forge › Inventaire › Armes, simuler un perk sur l'arme possédée `w1` (même méthode que les contrôles de simulation existants), ouvrir Détails → `[role=dialog] [data-appliquer-en-jeu]` présent. **Ne pas cliquer le bouton.** Le contrôle doit échouer sans la correction et passer avec.
- **Branche :** `draft-ergo-a0ter-appliquer-armes`, PR vers `draft-ergonomie`, à fusionner dès qu'elle est verte (entre deux sous-lots, jamais au milieu d'une mise à jour).
- **Article II :** aucune écriture nouvelle ; le bouton et sa confirmation existent déjà (v0.6.0), on le rend seulement visible là où il manquait.
- **A-TESTER :** case « Forge › Inventaire › Armes, perk simulé sur une arme possédée, Détails : le bouton « Appliquer en jeu » est présent (ne pas cliquer) ».

**A0.5 Article IX.** Remplacer, dans `documentation/methode/CONSTITUTION.md`, le paragraphe « **Tests UI Playwright (`tests/ui/`) :** ils **ne tournent pas en CI** … » par :

> **Tests UI Playwright (`tests/ui/`) — décision d'Ory du 11/12/2026 :** (1) les 5 parcours du test utilisateur (`tests/ui/parcours-*.py`) tournent à chaque envoi sur GitHub (job `interface` de `ci.yml`), sans écran, avec le faux inventaire ; (2) les scripts listés dans `tests/ui/PORTE-RELEASE.txt` tournent avant chaque version du `.exe` (job `tests-interface` de `release.yml`) et la bloquent s'ils échouent ; un script n'entre dans cette liste qu'une fois vert sur GitHub, et le but est d'y mettre tous les scripts de `tests/ui/` ; (3) les séries de `tests/logique/` qui lisent le code source des composants sont remplacées peu à peu par des tests d'écran, au fil des chantiers qui touchent ces composants. En local : `node tests/lancer-interface.mjs` (tous) ou `node tests/lancer-interface.mjs <nom>,<nom>`. Les tests UI doivent ÉCHOUER vite (attente courte) plutôt que de planter après 30 s sur un élément absent (leçon DEVLOG 24/10).

Le point (1) n'est vrai qu'après A12 : écrire l'article en A0 tel quel, A12 le rend exact. Mettre à jour la date en tête de la constitution et consigner la décision dans l'entrée DEVLOG **du même commit** (Article XI).

### A1 — Vouvoiement partout

**Règle :** tout texte visible par l'utilisateur (texte JSX, chaînes, `title`, `aria-label`, `placeholder`, messages d'erreur) vouvoie. Les commentaires de code ne sont pas concernés.

**Remplacements connus (à faire au caractère près) :**

| Fichier | Avant | Après |
|---|---|---|
| `components/AppliquerEnJeu.tsx` (~137) | « s'appliquent à ton compte Destiny 2 » | « s'appliquent à votre compte Destiny 2 » |
| `components/BarrePartage.tsx` (~143, `title`) | « Enregistre ce build dans un fichier, à importer avec « Importer » » | « Enregistrez ce build dans un fichier, à importer avec « Importer » » |
| `components/BlocPartage.tsx` (~78) | « Enregistre le build affiché dans Mon Build parmi tes Load-outs, ou partage-le sans l'enregistrer. » | « Enregistrez le build affiché dans Mon Build parmi vos Load-outs, ou partagez-le sans l'enregistrer. » |
| `components/BlocPartage.tsx` (~99) | « est enregistré dans tes Load-outs. » | « est enregistré dans vos Load-outs. » |
| `components/EnregistrerBuild.tsx` (~58) | « Donne un nom à ce build, avec une description et une icône si tu veux. Il sera enregistré dans tes Load-outs, sur cet appareil seulement (pas sur ton compte Bungie). » | « Donnez un nom à ce build, avec une description et une icône si vous le souhaitez. Il sera enregistré dans vos Load-outs, sur cet appareil seulement (pas sur votre compte Bungie). » |
| `components/PageOptimiseur.tsx` (~375, `title`) | « Enregistre ce set comme load-out marqué « simulé » (badge 🔨). » | « Enregistrez ce set comme load-out marqué « simulé » (badge 🔨). » (la suite de la phrase ne change pas) |
| `components/SimulationModsArmure.tsx` (~222) | « +5 sur la statistique de ton choix » | « +5 sur la statistique de votre choix » |

**Exclus :** `components/DepartagerIconesAmbigues.tsx` et tout composant affiché uniquement en mode diagnostic (`import.meta.env.DEV` ou `DIAGNOSTICS_ACTIFS`), `GrilleDoctrine.tsx` ligne ~680 (c'est un commentaire).

**Nouveau test `tests/logique/vouvoiement.test.ts`** (écrit dans la même PR, il doit échouer avant les remplacements et passer après) :
- Parcourt tous les fichiers `src/**/*.ts` et `src/**/*.tsx`.
- Les analyse avec l'API du compilateur TypeScript (`ts.createSourceFile(…, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX ou TS)`), **pas avec des expressions régulières sur le fichier brut** (les commentaires et les adresses `https://` les rendraient fausses). Charger TypeScript **à l'exécution** pour que le lanceur `tests/logique/lancer.mjs` (esbuild) ne l'embarque pas : `import { createRequire } from "node:module"; const ts = createRequire(import.meta.url)("typescript") as typeof import("typescript");`.
- Ne regarde que les nœuds `StringLiteral`, `NoSubstitutionTemplateLiteral`, `TemplateHead`, `TemplateMiddle`, `TemplateTail` et `JsxText`.
- Signale tout mot isolé (insensible à la casse, bornes de mot Unicode `(?<![\p{L}\p{N}_])…(?![\p{L}\p{N}_])` avec le drapeau `u`) parmi : `tu`, `toi`, `ton`, `ta`, `tes`, `te`, `t'`, `t’`.
- Liste d'exceptions **explicite** dans le test, sous la forme `{ fichier, extrait, raison }` ; elle contient au départ `src/components/DepartagerIconesAmbigues.tsx` (fichier entier, outil de diagnostic) et rien d'autre. Toute autre exception éventuelle (par exemple un mot anglais « ta » dans une donnée) est ajoutée avec sa raison et signalée dans la PR.
- Le test affiche chaque occurrence fautive (fichier, ligne, extrait) et se termine par la ligne habituelle `N/N contrôles réussis` (même format que les autres séries, pour `lancer-tout.mjs`).

Le test ne détecte pas les impératifs à la 2ᵉ personne du singulier (« Enregistre », « Donne ») : ils sont couverts par le tableau ci-dessus. Vérifiez aussi à la main `grep -rnE "\b(Enregistre|Donne|Choisis|Clique|Ouvre|Sélectionne|Vérifie|Connecte|Charge|Regarde|Essaie|Reviens|Utilise|Coche|Tape|Glisse|Ajoute|Retire|Partage)\b" src --include=*.tsx` et corrigez toute forme qui s'adresse à l'utilisateur (« Charge la base… » décrit un bouton à la 3ᵉ personne : il reste).

### A2 — Plus de mots de développeur visibles

| Fichier | Avant | Après |
|---|---|---|
| `components/ResumeBuild.tsx` (~369) | `"(objet placeholder)"` | `"(objet sans nom)"` |
| `components/VueCarriere.tsx` (~95) | libellé `weaponBestType: "Type d'arme préféré (code brut)"` | `weaponBestType: "Type d'arme préféré"`, et `formaterValeurStat` renvoie `NON_DISPONIBLE` pour ce `statId` (la valeur est un code numérique que l'API ne traduit pas : règle du projet « non disponible », jamais deviné) |
| `components/VueCarriere.tsx` (table `LIBELLES_STATS_CONNUS`) | `weaponKillsSideArm` absent (affiché brut) | ajouter `weaponKillsSideArm: "Arme de poing"` |
| `components/SelecteurInventaire.tsx` (~890–896) | paragraphe « ℹ️ {n} autre(s) stat(s) rencontrée(s) … stats Armor 3.0 suivies par l'outil. » | paragraphe supprimé. Si `statsNonResolues` / `setStatsNonResolues` deviennent inutilisés, les supprimer aussi (sinon `tsc -b` échoue, `noUnusedLocals`). Ne pas toucher au calcul qui produit `resultat.statsNonResolues` dans `src/lib`. |
| `components/BlocContexte.tsx` (~232) | « Détail des choix de pondération : voir la section « Comprendre le score » de NOTICE.md. » | paragraphe supprimé (l'explication viendra dans le menu d'aide, lot C) |
| `components/GrilleDoctrine.tsx` (~259) | « La classe ne modifie aucun score (voir NOTICE.md) — elle sert… » | « La classe ne modifie aucun score — elle sert… » |

**Autres statIds bruts de la Carrière.** La règle d'Ory du 22/10 (« toutes les stats ») reste : un `statId` sans libellé s'affiche encore brut. Pour les faire disparaître : avant d'ouvrir la PR A2, Ory ouvre Carrière en mode diagnostic, copie la liste du bouton « statIds retournés » et la colle dans la PR ; Vibe ajoute un libellé français pour chaque `statId` absent de `LIBELLES_STATS_CONNUS`. Sans cette liste, A2 se livre avec le seul `weaponKillsSideArm`. **Ne pas inventer de `statId`.**

**Hors A2 :** `App.tsx` (~62) garde sa référence à `NOTICE.md` (écran « Configuration incomplète », destiné à qui compile l'appli). Les noms de saisons en anglais du Legendarium (table `d2-additional-info`) sont hors lot A. La rubrique « Énergétiques » du Legendarium est correcte dans le code (`lib/legendarium/modele.ts`, mise en capitales par le CSS) : rien à changer, simple vérification visuelle en recette (§6).

### A3 — Messages de prérequis avec le bouton qui règle le problème

**But :** chaque fois qu'une vue ne peut pas s'afficher faute de connexion ou de Manifest, elle le dit avec **un bouton qui lance l'action**, et pendant un chargement elle dit **« patientez »**, jamais « chargez ».

**A3.1 Nouveau composant `src/components/MessagePrerequis.tsx`.** Il exporte :

```ts
export type EtatCompte = "inconnu" | "deconnecte" | "lecture" | "non-lu" | "pret";
export type EtatManifest = { etat: "absent" | "en-cours" | "pret" | "erreur"; etape: string | null; erreur: string | null };
export interface EtatPrerequis {
  compte: EtatCompte;
  manifest: EtatManifest;
  seConnecter?: () => void;
  lireCompte?: () => void;
  chargerManifest?: () => void;
}
export const ETAT_PREREQUIS_PAR_DEFAUT: EtatPrerequis = {
  compte: "inconnu",
  manifest: { etat: "absent", etape: null, erreur: null },
};
export const PrerequisContext: React.Context<EtatPrerequis>; // createContext(ETAT_PREREQUIS_PAR_DEFAUT)
export default function MessagePrerequis(props: {
  compteManquant?: boolean;
  manifestManquant?: boolean;
  quoi: string;          // complément après « pour », ex. "voir vos armes"
  style?: React.CSSProperties; // fusionné APRÈS le style par défaut de chaque ligne
}): JSX.Element | null;
```

Rendu : **une ligne par prérequis manquant, compte d'abord, Manifest ensuite** ; `null` si aucun ne manque. Chaque ligne est un `<p data-prerequis="compte">` ou `<p data-prerequis="manifest">` (marge 0 0 0.4rem, taille 0.85rem, couleur `#e0c080` pour ⚠️, `#b7b3a8` pour ⏳), suivi, s'il y a un bouton, d'un `<button type="button" data-prerequis-action="…">` **dans** le `<p>`, après le texte et une espace. Un bouton n'est rendu que si la fonction correspondante existe dans le contexte (dans les pages de test, qui n'ont pas de fournisseur, il n'y a donc jamais de bouton).

Textes exacts (`{quoi}` = la prop ; `{etape}` = `manifest.etape` ; `{erreur}` = `manifest.erreur`) :

| Ligne | État du contexte | Texte | Bouton (`data-prerequis-action`) |
|---|---|---|---|
| compte | `inconnu` ou `deconnecte` | `⚠️ Vous n'êtes pas connecté à Bungie. Connectez-vous pour {quoi}.` | « Se connecter » (`se-connecter`) → `seConnecter()` |
| compte | `lecture` | `⏳ Lecture de votre compte Bungie en cours… Patientez : cette partie s'affichera toute seule.` | aucun |
| compte | `non-lu` ou `pret` | `⚠️ Votre compte Bungie n'a pas encore été lu. Il faut le lire pour {quoi}.` | « Lire mon compte » (`lire-compte`) → `lireCompte()` |
| manifest | `absent` | `⚠️ Manifest pas encore chargé : ce sont les données du jeu, nécessaires pour {quoi}.` | « Charger les données du jeu » (`charger-manifest`) → `chargerManifest()` |
| manifest | `en-cours` ou `pret` | `⏳ Chargement des données du jeu en cours ({etape}). Patientez : cette partie s'affichera toute seule.` — sans la parenthèse si `etape` est `null` | aucun |
| manifest | `erreur` | `⚠️ Le chargement des données du jeu a échoué : {erreur}` | « Réessayer » (`charger-manifest`) → `chargerManifest()` |

Les cas `compte: "pret"` et `manifest: "pret"` alors que la vue signale un manque sont des instants de transition (le composant parent n'a pas encore reçu la donnée) : on affiche le texte indiqué, sans autre logique.

Les sous-chaînes « pas connecté à Bungie », « Connectez-vous pour afficher vos Triomphes » et « Manifest pas encore chargé » sont **volontairement conservées** : des tests d'interface existants les cherchent (`forge.py`, `forge-armures.py`, `forge-collection-armures.py`, `forge-inventaire.py`, `vue-accomplissements.py`, `legendarium*.test.tsx`).

**A3.2 État du Manifest remonté par `RechercheManifest.tsx`.** Ajouter deux props facultatives :

```ts
onEtatChargement?: (e: EtatManifest) => void;
demandeChargement?: number;
```

- Calcul de l'état, à partir des états internes existants (`dbFr`, `etapeChargement`, `erreurChargement`) : `pret` si `dbFr !== null` ; sinon `en-cours` si `etapeChargement !== null` ; sinon `erreur` si `erreurChargement !== null` ; sinon `absent`. `etape` = `etapeChargement`, `erreur` = `erreurChargement`.
- Émission : un `useEffect` dépendant de `[etat, etapeChargement, erreurChargement]` (valeurs primitives, pas d'objet recréé) appelle `onEtatChargement?.(…)`.
- Déclenchement à distance : un `useEffect` dépendant de `[demandeChargement]` appelle `chargerManifests()` **si** `demandeChargement` est un nombre `> 0`, `etapeChargement === null` et `dbFr === null`. Sinon il ne fait rien. Il ne se déclenche pas au premier rendu avec `0` ou `undefined`.
- Rien d'autre ne change dans `RechercheManifest.tsx` (le bouton « Charger le Manifest (FR + EN) », la vérification au démarrage, le téléphone en français seul restent identiques). `RechercheManifest` reste monté en permanence dans `DashboardPage` (il l'est déjà : vue cachée par `display: none`), ce qui permet le chargement depuis n'importe quelle vue.

**A3.3 Fournisseur dans `pages/DashboardPage.tsx`.**
- Extraire le gestionnaire `onClick` du bouton `actions.connexion-bungie` (bloc Connexion, ~ligne 520) dans une fonction `lancerConnexion` **sans changer son contenu**, et l'utiliser pour ce bouton et pour `seConnecter`.
- Nouveaux états : `const [etatManifest, setEtatManifest] = useState<EtatManifest>(ETAT_PREREQUIS_PAR_DEFAUT.manifest)` et `const [demandeManifest, setDemandeManifest] = useState(0)`.
- Passer `onEtatChargement={setEtatManifest}` et `demandeChargement={demandeManifest}` à `<RechercheManifest … />` (les props existantes ne changent pas).
- Valeur du contexte (avec `useMemo`) :
  - `compte` : `!connecte ? "deconnecte" : memberships.length > 0 ? "pret" : enCours ? "lecture" : "non-lu"` (`enCours` est l'état du bouton « Tester la connexion » ; vérifiez qu'il ne sert qu'à lui — sinon signalez-le).
  - `manifest` : `etatManifest`.
  - `seConnecter: lancerConnexion`, `lireCompte: testerConnexion`, `chargerManifest: () => setDemandeManifest((n) => n + 1)`.
- Envelopper **tout** le rendu de `DashboardPage` dans `<PrerequisContext.Provider value={…}>`.
- Sur le site, « Se connecter » redirige vers Bungie puis revient sur la page d'accueil de l'appli : c'est le comportement existant, il est accepté.

**A3.4 Messages à remplacer.** Remplacer le paragraphe existant par `<MessagePrerequis … />` **avec la même condition d'affichage qu'aujourd'hui** (la condition ne change jamais ; seul le texte et le bouton changent) :

| Fichier (~ligne) | Message actuel (début) | Remplacement |
|---|---|---|
| `Bibliotheque.tsx` (~53) | branche « ⚠️ Manifest pas encore chargé. Chargez-le depuis Build Analyzer… » de l'en-tête | quand `dbPresent` est faux : `<MessagePrerequis manifestManquant quoi="lire le Legendarium" />` à la place du `<p>` entier (pas de `<p>` dans un `<p>`) ; la branche « ✅ Manifest chargé : le Legendarium aura tout ce qu'il lui faut. » reste dans son `<p>` actuel, inchangée |
| `InventaireArmes.tsx` (~137) | « ⚠️ Vous n'êtes pas connecté à Bungie : connectez-vous (bloc « Connexion à Bungie ») pour voir vos armes. » | `if (!membership) return <MessagePrerequis compteManquant quoi="voir vos armes" />;` |
| `InventaireArmes.tsx` (~138) | « ⚠️ Manifest pas encore chargé. Chargez-le depuis Build Analyzer… » | `if (!db) return <MessagePrerequis manifestManquant quoi="voir vos armes" />;` |
| `InventaireArmures.tsx` (~123 et ~124) | les deux mêmes messages, « pour voir vos armures » | idem avec `quoi="voir vos armures"` |
| `CollectionArmes.tsx` (~116) | « ⚠️ Manifest pas encore chargé… » | `<MessagePrerequis manifestManquant quoi="parcourir la collection d'armes" />` |
| `CollectionArmures.tsx` (~77) | idem | `<MessagePrerequis manifestManquant quoi="parcourir la collection d'armures" />` |
| `VueAccomplissements.tsx` (~158) | « Connectez-vous pour afficher vos Triomphes de compte. » | `<MessagePrerequis compteManquant quoi="afficher vos Triomphes de compte" />` |
| `VueAccomplissements.tsx` (~163) | « ⚠️ Manifest non chargé : les noms des triomphes sont non disponibles… » | `<MessagePrerequis manifestManquant quoi="afficher les noms des triomphes" />` |
| `VueCarriere.tsx` (~184) | « Connectez-vous pour afficher les statistiques de votre compte. » | `<MessagePrerequis compteManquant quoi="afficher les statistiques de votre compte" />` |
| `PageOptimiseur.tsx` (~208) | `<span>` « Connectez-vous pour charger votre inventaire. » | `<MessagePrerequis compteManquant quoi="charger votre inventaire" style={{ margin: 0 }} />` (le parent est un `<div>` en flex : un `<p>` y est valide) |
| `SelecteurInventaire.tsx` (~842) | « Nécessite d'avoir cliqué sur "Tester la connexion" ET d'avoir chargé le Manifest avant de pouvoir lister vos objets. » | `<MessagePrerequis compteManquant={!membership} manifestManquant={!db} quoi="lister vos objets" />` (Vibe vérifie que `indisponible` vaut bien `!membership \|\| !db` ; sinon il le signale) |
| `GrilleDoctrine.tsx` (~379) | « Nécessite d'être connecté (bloc Bungie.net) ET d'avoir chargé le Manifest (bloc Recherche)… » | `<MessagePrerequis compteManquant={!membership} manifestManquant={!db} quoi="lister vos sous-classes" />` |
| `RappelDoctrine.tsx` (~143) | « Chargez le Manifest pour afficher les noms de la Doctrine de ce build. » | la chaîne est dans un ternaire à l'intérieur d'un `<p>` : restructurer en `{!db && doctrineAConfigurer(subclass) ? <MessagePrerequis manifestManquant quoi="afficher les noms de la Doctrine de ce build" style={{ margin: 0 }} /> : <p …>Ce build ne contient aucune configuration de Doctrine enregistrée.</p>}` (le `<p>` garde son style actuel) |
| `FicheBuild.tsx` (~232) | « Chargez le Manifest pour afficher les noms de la doctrine. » (condition `!fiche.manifestDisponible`, inchangée) | `<MessagePrerequis manifestManquant quoi="afficher les noms de la Doctrine" style={{ margin: 0 }} />` |
| `ResumeBuild.tsx` (~960) | « Chargez le Manifest pour voir le détail. » | `<MessagePrerequis manifestManquant quoi="voir le détail" />` |
| `Souhaits.tsx` (~319) | « Chargez le Manifest (onglet Manifest) pour régler les perks visées. » | `<MessagePrerequis manifestManquant quoi="régler les perks visées" />` |

**Ne changent pas en A3** (ils dépendent de l'inventaire partagé du lot B) : les messages « rechargez votre inventaire » de `SimulationModsArmure.tsx`, `FenetreDetailsPiece.tsx`, `AppliquerEnJeu.tsx`, « ⚠️ Chargez d'abord votre inventaire pour lancer l'optimiseur. » (`InventaireArmures.tsx` ~133), l'information de `BarreRechercheLoadouts.tsx` (~59), « Aucun contenu (Manifest pas encore chargé). » (`Bibliotheque.tsx` ~421), les raisons internes de `CollectionArmes/Armures` (`setRaisonCollections(...)`), et `VitrineSoloFlawless.tsx` (retirée de l'affichage en A9).

### A4 — Forge : l'inventaire se charge tout seul

- `InventaireArmes.tsx` et `InventaireArmures.tsx` reçoivent une prop facultative `actif?: boolean` (valeur par défaut `false`).
- Dans chacun, ajouter :

```ts
const tentativeAuto = useRef(false);
useEffect(() => { tentativeAuto.current = false; }, [membership]);   // reconnexion : on retente une fois
useEffect(() => {
  if (actif && membership && db && pieces === null && !enCours && !tentativeAuto.current) {
    tentativeAuto.current = true;
    void charger();
  }
}, [actif, membership, db, pieces, enCours]);
```

(`charger`, `pieces`, `enCours` existent déjà ; si l'un a un autre nom, adaptez sans changer sa logique.)
- `PageForge.tsx` passe `actif={vue === "inventaire" && objet === "armes"}` à `InventaireArmes` et `actif={vue === "inventaire" && objet === "armures"}` à `InventaireArmures`. **Pas** pour `objet === "optimiseur"` (l'optimiseur rejoindra Mon Build au lot B) ni pour la vue Collection.
- Une seule tentative automatique par montage : en cas d'échec, le message d'erreur existant s'affiche (« Votre session Bungie a expiré : reconnectez-vous, puis réessayez. » ou le message de l'erreur) et le bouton « Charger mon inventaire » reste là pour réessayer. **Jamais** de nouvel essai automatique en boucle.
- Le bouton « Charger mon inventaire » et le bouton d'actualisation restent tels quels.
- C'est une **lecture** du profil (même appel `listerObjetsPossedes` qu'aujourd'hui) : aucune écriture chez Bungie (Article II).
- Tests : les pages de test qui montent `InventaireArmes`/`InventaireArmures` directement n'ont pas `actif` → aucun changement. Si un script monte `PageForge` et clique « Charger mon inventaire » dans la vue Inventaire, remplacer le clic par l'attente de la liste (`[data-arme]` ou l'attribut équivalent des armures), avec une attente courte (Article IX).

### A5 — Souhaits

- **Erreur visible.** Ligne ~78 : `.catch(() => { if (!annule) setObjets([]); })`. Ajouter un état `const [erreurInventaire, setErreurInventaire] = useState<string | null>(null)`, le remettre à `null` au début de l'effet, et dans le `catch` : `setObjets([])` **et** `setErreurInventaire(e instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis rouvrez Souhaits." : "Impossible de lire votre inventaire : les pastilles « possédé » ne sont pas à jour.")` (importer `SessionExpiree` depuis le même module que `InventaireArmes.tsx`). Afficher, en haut de la liste des souhaits, `<p data-erreur-inventaire-souhaits="" style={{ color: "#e0c080", fontSize: "0.85rem" }}>⚠️ {erreurInventaire}</p>` quand il n'est pas `null`. Les autres `catch` de `Souhaits.tsx` (vignettes, éléments, sources) restent silencieux : ils n'empêchent rien.
- **Numérotation.** Ligne ~308 : `Prise {colonne.socketIndex}` devient `{libelleColonne(colonne)}` (fonction de `lib/manifest/colonnesArme.ts`, déjà utilisée par la fenêtre Détails) : les colonnes s'appellent « Colonne 1… » ou « Mods utilisables », comme dans Détails.
- **Débordement.** Sur ce même `<label>` (affichage `flex`) : ajouter `minWidth: 0` au `<label>` et au `<select>` `minWidth: 0, maxWidth: "100%", textOverflow: "ellipsis"`. Le texte de la colonne garde sa largeur minimale (`minWidth: '4.5rem'`) et `flexShrink: 0`. Critère : à 1 150 px de large comme à 380 px, aucune liste ne dépasse de sa carte.

### A6 — Simulation : « Voir » et « Revenir au réel » près du score

- **Où :** dans `pages/DashboardPage.tsx`, juste après les badges existants « 🔨 Score calculé avec … » (~lignes 827–846), affiché quand `simulationActive` est vrai (variable existante : `nbSimulees + nbArmuresSim > 0`). **Les badges existants ne changent pas** (un test les vérifie).
- **Rendu :** `<div data-pastille-simulation="" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>` contenant deux boutons :
  - « Voir les simulations » (`data-voir-simulations=""`) ;
  - « Revenir au réel » (`data-revenir-au-reel=""`), avec `title="Efface les perks et mods simulés dans la Forge. Les ajustements de stats (boutons −/+) ne sont pas touchés."`.
- **Voir les simulations :** `setVue("forge")` et nouvelle demande à `PageForge` par une prop facultative `demandeVoirSimulations?: { objet: "armes" | "armures"; demande: number }` avec `objet = nbSimulees > 0 ? "armes" : "armures"` et `demande = Date.now()`. Dans `PageForge`, un `useEffect` sur `demandeVoirSimulations?.demande` : `setVue("inventaire")`, `setObjet(objet)`, `setArmuresMontees(true)` si `objet === "armures"`, puis transmet `filtreSimuleesDemande={demande}` à `InventaireArmes` ou `InventaireArmures` (nouvelle prop facultative `filtreSimuleesDemande?: number`), qui font `setSeulementSimulees(true)` quand cette valeur change et est `> 0`.
- **Revenir au réel :** dans `DashboardPage`, `const vide = SIMULATIONS_VIDES(); const avant = simulations; mettreAJourSimulations(() => vide); setRetourReel({ avant, vide })` (nouvel état `retourReel: { avant: Simulations; vide: Simulations } | null`). Tant que `retourReel` n'est pas `null` **et** que `simulations === retourReel.vide` (le joueur n'a rien simulé depuis), afficher à la place de la pastille : `<div data-annuler-retour-reel="">Simulations effacées. <button type="button">Annuler</button></div>` ; « Annuler » fait `mettreAJourSimulations(() => retourReel.avant)` puis `setRetourReel(null)`. Un minuteur de 10 s remet `retourReel` à `null` (nettoyé au démontage). Rien n'est stocké en plus (aucune nouvelle clé, Article X) : seule la clé existante des simulations est écrite par le magasin, comme aujourd'hui.
- **Pas de fenêtre de confirmation** (`window.confirm` interdit) : la sécurité, c'est « Annuler ».
- Enregistrement, partage, exports, équipement : inchangés (ils utilisent déjà les perks réels).

### A7 — Emplacements vides écrits en clair

Dans `pages/DashboardPage.tsx` (~855–870), la ligne « ⚠️ Build rempli à {taux}% ({remplis}/{total} emplacements) » garde son texte et sa couleur ; on **retire** son attribut `title` (« Emplacements vides :\n• … ») et on ajoute dessous, quand `resultat.completion.manquants.length > 0` :

```tsx
<div data-emplacements-vides="" style={{ fontSize: "0.8rem", color: "#e0c080" }}>
  Emplacements vides : {resultat.completion.manquants.join(", ")}.
</div>
```

Quand le build est complet, rien n'est ajouté (la ligne « Tous les emplacements sont remplis » éventuelle reste comme aujourd'hui).

### A8 — Fenêtres au clavier, vrais noms pour les lecteurs d'écran

**A8.1 Nouveau hook `src/lib/useDialogueClavier.ts` :**

```ts
export function useDialogueClavier(ref: React.RefObject<HTMLElement | null>, onFermer: () => void, actif: boolean = true): void;
```

Comportement, quand `actif` est vrai :
1. À l'ouverture : mémorise `document.activeElement`, empile la fenêtre sur une **pile au niveau du module** (tableau partagé), donne `tabIndex = -1` au conteneur `ref.current` s'il n'a pas de `tabIndex`, puis met le focus **sur le conteneur** (pas sur un bouton : évite d'activer « Appliquer » ou « Supprimer » par un Entrée réflexe). Si un élément interne porte `data-focus-initial`, c'est lui qui reçoit le focus.
2. Un seul écouteur `keydown` sur `document`. **Seule la fenêtre en haut de la pile réagit.**
   - `Escape` : `preventDefault()`, `onFermer()`.
   - `Tab` / `Shift+Tab` : le focus tourne parmi les éléments focusables **visibles** du conteneur (`a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])`, filtrés par `el.getClientRects().length > 0`) ; depuis le dernier, Tab revient au premier ; depuis le premier (ou le conteneur), Shift+Tab va au dernier. Aucun focusable : le focus reste sur le conteneur.
3. À la fermeture (démontage ou `actif` qui passe à faux) : retire la fenêtre de la pile et rend le focus à l'élément mémorisé s'il est encore dans le document (`document.contains`).

Tests (Article III ; les tests de `tests/logique/` tournent sous Node **sans DOM**) :
- La pile est écrite en fonctions pures exportées du même fichier (`empilerDialogue(id): void`, `depilerDialogue(id): void`, `estAuSommet(id): boolean`, `listeFocusSuivant(nb, indexActuel, arriere): number` qui calcule l'index suivant avec retour au début ou à la fin) et testée dans `tests/logique/dialogue-clavier.test.ts` : deux fenêtres empilées → seule la seconde est au sommet ; on dépile la seconde → la première redevient au sommet ; dépiler un identifiant absent ne change rien ; Tab depuis le dernier → 0 ; Shift+Tab depuis 0 (ou depuis le conteneur, index −1) → dernier ; 0 focusable → −1.
- Le comportement réel au clavier est testé dans un script d'interface `tests/ui/dialogue-clavier.py` + `tests/ui/entree-dialogue-clavier.tsx` (une Modale qui ouvre une seconde Modale) : Échap ne ferme que celle du dessus ; Tab sur le dernier bouton revient au premier ; après fermeture, le focus revient au bouton qui l'a ouverte.

**A8.2 Branchements :**

| Fenêtre | Fichier | Changement |
|---|---|---|
| Modale générique (Appliquer en jeu, Modifier, Exporter, Choix du personnage) | `components/Modale.tsx` | retirer l'écouteur `window` « Escape » actuel ; ajouter une `ref` sur la boîte `role="dialog"` et `useDialogueClavier(ref, onFermer)` |
| Détails d'une arme ou armure | `components/FenetreDetailsPiece.tsx` | retirer l'écouteur `window` « Escape » (~75) ; `useDialogueClavier` sur la boîte `role="dialog"` existante |
| Fiche du build | `components/FicheBuild.tsx` | retirer l'écouteur `window` « Escape » (~170) ; sur la boîte intérieure (celle qui fait `stopPropagation`), ajouter `role="dialog" aria-modal="true" aria-label={\`Fiche du build « ${fiche.nom} »\`}` et `useDialogueClavier` |
| Crédits | `pages/DashboardPage.tsx` (~931–945) | `useDialogueClavier(refCredits, () => setCreditsOuverts(false), creditsOuverts)` avec `refCredits` sur la boîte `role="dialog"` existante (hook appelé sans condition, piloté par `actif`) |
| Tiroir Load-outs | `components/PanneauLoadouts.tsx` | en mode `tiroir` et `ouvert` : un écouteur `keydown` sur `document` ferme le tiroir sur Échap **seulement si aucun élément `[aria-modal="true"]` n'est présent dans le document** (sinon c'est la fenêtre ouverte par-dessus qui se ferme) ; à la fermeture par Échap, le focus revient au bouton d'onglet du tiroir. Pas de piège de focus (le tiroir n'est pas modal). |

**A8.3 Vrais noms des blocs repliables.** Dans `components/BlocRepliable.tsx`, ajouter :

```ts
const LIBELLES_BLOCS: Record<BlocId, string> = {
  connexion: "Connexion à Bungie",
  "mon-build": "Mon Build",
  inventaire: "Mon Inventaire",
  manifest: "Recherche dans le Manifest",
  doctrine: "Doctrine et Élément",
  artefact: "Artefact",
  sauvegarde: "Sauvegarde et partage du build",
};
```

et remplacer `alt={\`Titre du bloc ${id}\`}` par `alt={LIBELLES_BLOCS[id]}`, `aria-label={\`Contenu du bloc ${id}\`}` par `aria-label={LIBELLES_BLOCS[id]}`. (Libellés repris des titres des images SVG du pack, `public/assets/blocs-repliables/titre-*-deplie.svg`.) Le `Record<BlocId, string>` garantit à la compilation qu'aucun bloc n'est oublié.

### A9 — Retrait de l'affichage du tiroir « Solo sans mourir »

- `pages/DashboardPage.tsx` : supprimer la ligne `<PanneauTriomphes profil={profilTriomphes} db={db} />` (~792) et l'import `import PanneauTriomphes from "../components/PanneauTriomphes";` (~28).
- **Garder** les fichiers `PanneauTriomphes.tsx`, `VitrineSoloFlawless.tsx`, `IconeCrane.tsx` (la future vitrine de l'espace « Compte » pourra les reprendre) et l'état `profilTriomphes` (toujours utilisé par `VueAccomplissements`).
- Test à adapter : `tests/ui/vue-carriere.py` (~23) exige aujourd'hui `"<PanneauTriomphes profil={profilTriomphes} db={db} />" in dash` → remplacer par `… not in dash` et mettre à jour le libellé du contrôle (« le tiroir « Solo sans mourir » n'est plus affiché (décision du 11/12/2026) »). Les contrôles qui vérifient que `VitrineSoloFlawless` est dans `PanneauTriomphes.tsx` restent vrais : ne pas les toucher.
- Vérifier que le tiroir Load-outs garde sa place et son comportement.

### A10 — Ménage du mode diagnostic

Registre `src/lib/diagnosticsArchives.ts`. Proposition (la validation de cette spec vaut accord d'Ory ; il peut cocher autrement) :

| Drapeau | Aujourd'hui | Proposé | Raison |
|---|---|---|---|
| `modsEnDouble` | `true` | **`false`** | son propre commentaire dit « à archiver » une fois les doublons identifiés |
| `extraireArtefactActif` | `true` | **`false`** | lit une table Bungie de l'ancien système d'artefact, confirmée inutilisable (commentaire du 26/08) |
| `diagnosticMobile` | `true` | `true` | chantier mobile en cours |
| `coutsEnergieMods`, `statsBase` | `true` | `true` | contrôlent le modèle d'armure à chaque saison |
| `statIdsCarriere` | `true` | `true` | sert en A2 à relever les statIds sans libellé |
| `diagnosticHashesArtefact`, `diagnosticTextesDoctrine`, `diagnosticIconesDoctrine`, `controleAntiChampionExotiques`, `controleIconesPerksArtefact` | `true` | `true` | contrôles à refaire à chaque saison |
| `diagnosticCheminsJson`, `diagnosticPilier2`, `simulerExpirationSession` | `false` | `false` | déjà archivés |

- Passer une valeur à `false` = **ne rien supprimer d'autre** (le code du bouton reste, prêt à resservir : c'est le principe du registre). Ajouter devant l'entrée un commentaire `✅ ARCHIVÉ (JJ/12/2026, ergonomie lot A)` avec la raison.
- Test à adapter : `tests/logique/diagnostic-mods-doublons.test.ts` (~87) vérifie `/modsEnDouble: true/` → remplacer par `/modsEnDouble: false/` et ajuster le libellé du contrôle. Rien d'autre dans ce test.

### A11 — Lisibilité : tailles, gris, cibles

**Portée :** `src/components/**/*.tsx`, `src/pages/**/*.tsx`, `src/**/*.css`. **Exclus :** tout `src/lib/**` (dont les exports image/HTML/PDF : `lib/htmlExport.ts`, `lib/souhaits/export.ts`, `lib/legendarium/exportImage.ts`, `lib/loadouts/exportFiche.ts` — leurs sorties doivent rester identiques), les composants de diagnostic (`DepartagerIconesAmbigues.tsx`, `InterrupteurModeDiagnostic.tsx`, `Controle*.tsx`, `Diagnostic*.tsx`, et les blocs rendus sous `import.meta.env.DEV`), et les glyphes décoratifs (le triangle `font-size: 10px` de `index.css` ~180).

**A11.1 Taille minimale 12 px.** Toute taille de texte strictement inférieure à `0.75rem` (ex. `"0.6rem"`, `"0.65rem"`, `"0.68rem"`, `"0.7rem"`, `"0.72rem"`) ou à `12px` devient `0.75rem` (ou `12px` en CSS). Les tailles `≥ 0.75rem` ne bougent pas. Les tailles en `em` ne sont pas modifiées (relatives). Environ 450 occurrences : faire le remplacement par un script relu, puis vérifier visuellement (§6).

**A11.2 Gris lisible.** Couleur de texte `#7d7a70` → `#9a968a` ; couleur de texte `#5a5f6b` → `#9a968a` (sauf `components/icones/IconeTypeArme.tsx`, où c'est la couleur d'une icône, et `InterrupteurModeDiagnostic.tsx`). Contraste mesuré : `#9a968a` donne 6,5:1 sur `#0d0f14`, 5,9:1 sur `#161922`, 5,0:1 sur `#232733` (WCAG 1.4.3 : 4,5:1 minimum), contre 3,5 à 4,5:1 aujourd'hui. Ne remplacer que dans une propriété de couleur de texte (`color`), pas dans une bordure ni un fond.

**A11.3 Cibles de 24 px.** Sur les écrans de la recette (§6, liste « écrans de contrôle »), exécuter dans la console :

```js
[...document.querySelectorAll('button, select, input[type=checkbox], input[type=radio], [role=button], [role=tab], a[href]')]
  .filter((e) => e.getClientRects().length && !e.closest('[aria-hidden="true"]'))
  .map((e) => [e, e.getBoundingClientRect()])
  .filter(([, r]) => r.width < 24 || r.height < 24)
  .map(([e, r]) => `${Math.round(r.width)}×${Math.round(r.height)} ${e.tagName} ${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 40)}`)
```

Chaque élément listé est corrigé **un par un** (`minHeight: "1.5rem"`, `minWidth: "1.5rem"` ou un `padding` plus grand), **sans règle CSS globale sur `button`** (elle casserait les titres des blocs repliables et les icônes de perks). Exception admise (WCAG 2.5.8, « espacement ») : une icône plus petite dont le cercle de 24 px centré ne touche aucune autre cible ; chaque exception est listée dans la PR avec sa capture.

**Tests à adapter en A11 :** uniquement les assertions qui figent une taille ou une couleur changée ici. Connue : `tests/ui/badge-verbe-simule.py` (~23) attend `s.fontSize === '11.2px'` → `'12px'`. Toute autre assertion de ce type est listée dans la PR.

### A12 — Les 5 parcours d'interface à chaque envoi

- Cinq scripts `tests/ui/parcours-connexion.py`, `parcours-arme.py`, `parcours-perks.py`, `parcours-enregistrer.py`, `parcours-equiper.py`, avec leurs pages `tests/ui/entree-parcours-*.tsx` (ou une page commune `entree-parcours.tsx` paramétrée par l'adresse, au choix), construites par `tests/ui/build.mjs` avec les **faux modules existants** (`tests/ui/faux/` : Bungie, OAuth, inventaire, Manifest).
- Ce que chaque parcours prouve (sans aucun appel réseau réel) :
  1. **connexion** : depuis l'état déconnecté, le message de prérequis de la Forge affiche « Se connecter » ; après connexion simulée et lecture du compte, l'inventaire de la Forge s'affiche tout seul (A4).
  2. **arme** : retrouver une arme possédée par son élément et un perk (filtres existants de la Forge › Inventaire), ouvrir Détails, fermer avec Échap, le focus revient au bouton d'origine (A8).
  3. **perks** : simuler un perk dans Détails, le badge « 🔨 Score calculé avec des perks simulés » et la pastille `data-pastille-simulation` apparaissent ; « Revenir au réel » les retire ; « Annuler » les remet (A6).
  4. **enregistrer** : enregistrer le build (texte « Donnez un nom à ce build… »), le retrouver dans l'onglet Load-outs après rechargement de la page (stockage local du navigateur de test).
  5. **équiper** : ouvrir « Appliquer en jeu » sur le faux compte, vérifier le texte « s'appliquent à votre compte Destiny 2 » et que **rien n'est envoyé** tant que le bouton de confirmation n'est pas cliqué : 0 appel d'écriture attendu. Si `tests/ui/faux/bungie.ts` ne compte pas encore ces appels, y ajouter un compteur lisible par le script (`window.__ecrituresBungie`). Ne pas cliquer la confirmation.
- **État de départ.** Si les faux modules ne permettent pas de simuler la redirection de connexion, un parcours démarre dans l'état que les faux modules savent produire (par exemple déjà connecté avec le jeton factice) et le dit dans son en-tête ; l'objectif de chaque parcours reste celui décrit.
- `ci.yml` : nouveau job `interface` (ubuntu, mêmes étapes d'installation qu'en A0.3) qui lance `node tests/lancer-interface.mjs parcours-connexion,parcours-arme,parcours-perks,parcours-enregistrer,parcours-equiper` à chaque `push` et `pull_request`. Le job `logique` ne change pas.
- **Garde-fou :** si monter l'appli complète (`DashboardPage`) avec les faux modules exige de modifier du code de `src/` pour le rendre testable, **arrêtez-vous** et décrivez le besoin dans la PR : aucune modification de `src/` n'est autorisée dans A12.

### A13 — Correctifs relevés pendant la recette (14/12/2026)

Remarques d'Ory et mesures de Claude sur la préversion `draft-ergonomie` le 14/12/2026. Une seule branche `draft-ergo-a13-correctifs-recette`, partie de `draft-ergonomie` à jour (commit `2201658` ou plus récent), une seule PR vers `draft-ergonomie`. Aucun calcul de score ne change (Article I) ; aucune clé de stockage (Article X) ; aucun appel Bungie (Article II).

**A13.1 — Icône officielle de l'élément dans les textes d'artefact** (`src/components/RenduTextePerk.tsx`, `src/components/SelecteurArtefact.tsx`)

Constat : dans le bloc Artefact, le jeton `[icone solaire]` d'une perk (« Munitions incendiaires pour fusil ») s'affiche avec l'icône dessinée de l'appli, alors que les cartes d'armes affichent l'icône officielle de Bungie (`IconeElementArme` passe `urlOfficielle`). Décision d'Ory : garder icône + nom, avec l'icône officielle.

1. Dans `RenduTextePerk.tsx`, ajouter un dernier paramètre facultatif aux deux fonctions, sans changer leur comportement quand il est absent :
   - `function rendreJeton(motCle: string, cle: string, urlElement?: (element: DamageElement) => string | undefined): ReactNode`
   - `export function rendreTextePerk(texte: string, urlElement?: (element: DamageElement) => string | undefined): ReactNode`, qui appelle `rendreJeton(jeton[1], \`j${i}\`, urlElement)`.
2. Dans la branche `if (ELEMENTS[normalise])` de `rendreJeton`, remplacer `<IconeElement element={ELEMENTS[normalise]} taille={16} />` par :
   ```tsx
   <IconeElement element={ELEMENTS[normalise]} taille={16} urlOfficielle={urlElement?.(ELEMENTS[normalise])} />
   ```
   Le `<span style={styleAlignement}>` qui l'entoure ne change pas. Le Prismatique n'a pas d'icône officielle (`obtenirIconeElementDoctrine` rend `undefined`) : il garde son dessin, comme sur les cartes d'armes. Le cinétique ne change pas (il utilise déjà la même icône que les cartes d'armes, `IconeMunition cle="degats_cinetique"`).
3. Dans la table `ELEMENTS` du même fichier, **supprimer** l'entrée `arc: "arc",`. Raison (à écrire en commentaire FR/EN) : en français, l'élément Arc s'appelle « Cryo-électrique » (entrées `cryo-électrique…` déjà présentes) ; « arc » désigne l'arme. Le seul jeton concerné, `[icone arc] "arcs"` (perk « Rechargement à distance »), affichait l'icône de l'élément au lieu de celle de l'arc ; il tombera désormais sur la table `ARMES` (`arc: "arc"`, déjà présente).
4. Dans `SelecteurArtefact.tsx`, l'unique appel `{rendreTextePerk(perk.description)}` devient :
   ```tsx
   {rendreTextePerk(perk.description, db ? (e) => obtenirIconeElementDoctrine(db, e) : undefined)}
   ```
   (`obtenirIconeElementDoctrine` y est déjà importé et `db` déjà disponible.)

**A13.2 — Nom de l'arme manquant après son icône** (`src/data/artefacts.ts`)

Constat : perk « Tirs soutenu » : « …en continu avec un [icône] vous confère… » : l'icône est seule, sans le nom. C'est le seul cas dans `artefacts.ts` (vérifié par Claude sur tous les jetons). Dans la description de la perk `nom: "Tirs soutenu"`, remplacer `avec un [icone fusil automatique] vous confère` par `avec un [icone fusil automatique] \"fusil automatique\" vous confère` (même écriture que la perk « Tir soutenu » d'un autre artefact, qui est correcte). Ne pas toucher au nom « Tirs soutenu ».

**A13.3 — Nouveau test `tests/logique/rendu-texte-perk.test.tsx`**

Même forme que les autres suites (`ok(...)`, total `N/M contrôles réussis`, `process.exit`), rendu statique par `renderToStaticMarkup` comme `legendarium-page.test.tsx`. Contrôles :

1. `rendreTextePerk('avec un [icone fusil de précision][icone solaire] "fusil de précision solaire"', url)` où `url` rend `"https://www.bungie.net/test/solaire.png"` pour `"solaire"` : le HTML contient `src="https://www.bungie.net/test/solaire.png"`.
2. Le même texte **sans** `url` : le HTML ne contient pas `bungie.net/test` (comportement d'avant).
3. `rendreTextePerk('des [icone arc] "arcs"', url)` : `url` n'est **jamais** appelée (le jeton est l'arme, pas l'élément).
4. `rendreTextePerk('[icone prismatique] "prismatique"', url)` : le HTML est rendu sans erreur (dessin du Prismatique conservé quand `url` rend `undefined`).
5. Données : dans `ARTEFACTS` (toutes les perks de `perksParTier[1]`, `[2]`, `[3]`), chaque description qui contient `[icone fusil automatique]` contient `[icone fusil automatique] "fusil automatique"`.

**A13.4 — Tiroir Load-outs : même titre stylisé replié et déplié** (`src/components/PanneauLoadouts.tsx`)

Constat d'Ory : replié, le tiroir montre la plaque de la charte (`selecteur.tiroir-loadouts`) ; déplié, un simple texte « 🗂️ Loadouts ». Remplacer le bloc d'en-tête actuel :

```tsx
<strong style={{ fontSize: enPage ? "1rem" : "0.9rem" }}>
  🗂️ Loadouts{enPage ? ` (${loadouts.length})` : ""}
</strong>
```

par :

```tsx
{enPage ? (
  <strong style={{ fontSize: "1rem" }}>🗂️ Loadouts ({loadouts.length})</strong>
) : (
  <img src={urlVisuel("selecteur.loadouts.repos")} alt="Loadouts" draggable={false} style={{ display: "block", height: "2.5rem", width: "auto", maxWidth: "100%" }} />
)}
```

C'est l'image horizontale de la **même** plaque que l'onglet replié, déjà livrée et déjà utilisée par le sélecteur de vues. En mode page (onglet Load-outs), le titre texte reste identique. Le bouton « Fermer » reste à droite. L'image n'est pas un bouton (aucun clic). `urlVisuel` est déjà importé dans le fichier. Largeur prévue : environ 170 px + 90 px pour « Fermer », dans les 296 px utiles du tiroir.

**A13.5 — Cibles de 24 px oubliées par A11** (six fichiers)

Mesures de Claude sur la préversion (hauteur ou largeur < 24 px). Pour chaque bouton cité, ajouter `minHeight: "1.5rem"` (et `minWidth: "1.5rem"` quand c'est indiqué) à son `style` (en créer un s'il n'en a pas), sans changer couleurs, textes ni comportement :

| Fichier | Élément (retrouver par le texte cité) | Mesure | Correction |
|---|---|---|---|
| `Bibliotheque.tsx` | les **trois** boutons `data-groupe-titre=""` (groupes « Cinétiques », « Énergétiques », « Lourdes » ; livres groupés comme « Ensembles d'armures » ; titres de livre de la liste des pages) | 243 × 18–20 | `minHeight: "1.5rem"` sur chacun des trois boutons. Sur la `<section data-groupe={livre.titre} data-liste-pages="" …>`, **retirer** le `minHeight: "1.5rem"` posé par A11 au mauvais endroit (sur la section au lieu du bouton). Le test `legendarium-page.test.tsx` (3 boutons `data-groupe-titre`, `margin-left:auto`) doit rester vert sans modification. |
| `SelecteurInventaire.tsx` | `<button onClick={charger} disabled={enCours}>` du texte « Charger mon inventaire » (bloc Mon Inventaire) | 154 × 21 | `style={{ minHeight: "1.5rem" }}` |
| `InventaireArmes.tsx` | `<button onClick={charger} disabled={enCours}>{enCours ? "Chargement…" : "Charger mon inventaire"}</button>` | même bouton natif | `style={{ minHeight: "1.5rem" }}` |
| `InventaireArmures.tsx` | les **deux** boutons « Charger mon inventaire » (même écriture) | même bouton natif | `style={{ minHeight: "1.5rem" }}` sur les deux |
| `SelecteurIconeLoadout.tsx` | les trois séries de boutons de la palette « Icône : » (émojis dont « ∅ », icônes d'activité `IconeLoadout`, icônes anti-champion) | 24 × 20 et 18 × 24 | sur les trois séries : `minWidth: "1.5rem", minHeight: "1.5rem", display: "inline-flex", alignItems: "center", justifyContent: "center"` (la série des émojis a déjà `minHeight` : ajouter seulement le reste) |
| `InterrupteurModeDiagnostic.tsx` | bouton « 🔧 Outils de diagnostic : … » (visible seulement pour le compte d'Ory ; exclu d'A11, repris ici car il est en bas de toutes les pages) | 284 × 15, texte 11,2 px | sur le `<p data-pied-diagnostic="">` : `fontSize: "0.75rem"` au lieu de `"0.7rem"` ; sur le bouton : `minHeight: "1.5rem"` ; couleur `#5a5f6b` → `#9a968a` (gris secondaire d'A11) |

**A13.6 — Badge « 🔨 simulé » des stats à gauche du bouton −** (`src/components/ResumeBuild.tsx`)

Demande d'Ory : dans Mon Build › Statistiques du build, le badge `{ajuste && <BadgeSimule title={…} />}` est aujourd'hui **après** le bouton + (`data-ajustement-plus`). Comme la ligne est calée à droite, son apparition fait glisser le − et le + vers la gauche, sous la souris. Déplacer **cette seule ligne**, sans la modifier, juste **avant** le bouton − (`{onChangerAjustement && ( <button … data-ajustement-moins={cle}`), dans le même `<span style={{ display: "inline-flex", … gap: "0.25rem" }}>`. Ordre obtenu : badge, −, valeur, +. Rien d'autre ne change (infobulle, attribut `data-badge-simule`, couleurs).

**Vérifications propres à A13 :** `npx tsc -b` 0 erreur ; `npm run test:logique` avec la nouvelle suite verte ; `node tests/lancer-interface.mjs` tous verts (en particulier `resumebuild`, `lien-score-affichage`, `faconnee-listes`, les 5 parcours) ; captures avant/après jointes à la PR : bloc Artefact (« Munitions incendiaires pour fusil », « Tirs soutenu », « Rechargement à distance »), tiroir Load-outs replié et déplié, une ligne de stat ajustée de Mon Build.

---

## 4. Périmètre

### 4.1 Dans le périmètre

- `src/components/` : `AppliquerEnJeu.tsx` (A1), `BarrePartage.tsx` (A1), `BlocContexte.tsx` (A2), `BlocPartage.tsx` (A1), `BlocRepliable.tsx` (A8), `Bibliotheque.tsx` (A3), `CollectionArmes.tsx`, `CollectionArmures.tsx` (A3), `EnregistrerBuild.tsx` (A1), `FenetreDetailsPiece.tsx` (A8), `FicheBuild.tsx` (A3, A8), `GrilleDoctrine.tsx` (A2, A3), `InventaireArmes.tsx`, `InventaireArmures.tsx` (A3, A4, A6), `MessagePrerequis.tsx` (nouveau, A3), `Modale.tsx` (A8), `PageForge.tsx` (A4, A6), `PageOptimiseur.tsx` (A1, A3), `PanneauLoadouts.tsx` (A8), `RappelDoctrine.tsx` (A3), `RechercheManifest.tsx` (A3), `ResumeBuild.tsx` (A2, A3), `SelecteurInventaire.tsx` (A2, A3), `SimulationModsArmure.tsx` (A1), `Souhaits.tsx` (A3, A5), `VueAccomplissements.tsx`, `VueCarriere.tsx` (A2, A3) ; plus, en A11 seulement, les changements de taille et de gris décrits dans les composants de la portée A11.
- A13 : `src/components/RenduTextePerk.tsx`, `SelecteurArtefact.tsx`, `PanneauLoadouts.tsx`, `Bibliotheque.tsx`, `SelecteurInventaire.tsx`, `InventaireArmes.tsx`, `InventaireArmures.tsx`, `SelecteurIconeLoadout.tsx`, `InterrupteurModeDiagnostic.tsx`, `ResumeBuild.tsx` ; `src/data/artefacts.ts` (une description) ; `tests/logique/rendu-texte-perk.test.tsx` (nouveau).
- `src/pages/DashboardPage.tsx` (A3, A6, A7, A8, A9, A11).
- `src/lib/useDialogueClavier.ts` (nouveau, A8), `src/lib/diagnosticsArchives.ts` (A10).
- `src/index.css` et autres `.css` de `src/` (A11 seulement).
- `tests/logique/vouvoiement.test.ts` (nouveau), `tests/logique/dialogue-clavier.test.ts` (nouveau), `tests/ui/dialogue-clavier.py` et `tests/ui/entree-dialogue-clavier.tsx` (nouveaux, A8), `tests/logique/diagnostic-mods-doublons.test.ts` (A10) ; `tests/ui/vue-carriere.py` (A9), `tests/ui/badge-verbe-simule.py` (A11), scripts touchés par A4 (si un clic devient une attente), `tests/ui/parcours-*.py` et leurs pages, `tests/ui/faux/bungie.ts` (compteur d'écritures, A12) ; `tests/lancer-interface.mjs` (nouveau, A0), `tests/lancer-tout.mjs` (correctif NaN, A0), `tests/ui/PORTE-RELEASE.txt` (nouveau, A0), scripts `tests/ui/*.py` remis à niveau (A0bis).
- `.github/workflows/ci.yml` (A0, A12), `.github/workflows/release.yml` (A0).
- `documentation/methode/CONSTITUTION.md` (A0, Article IX), `documentation/specs/INDEX.md`, `DEVLOG.md`, `package.json` (version, à la livraison finale seulement), A-TESTER (§6).

### 4.2 Hors périmètre (règle anti-régression, Article V)

- **Tout ce qui n'est pas listé en 4.1.** En particulier : le moteur de score et tout `src/lib/` hors des deux fichiers cités (Article I : un même build garde **exactement** le même score), les exports, le stockage et ses clés (Article X), la CSP et la liste blanche réseau, `electron/`.
- **Lot B (ne pas anticiper) :** panneau Résultat à deux vues, barre « Prêt » et inventaire chargé une seule fois pour toutes les vues, catalogue des codes FA-…, adresse par vue, brouillon de Mon Build, repli sous 1 100 px, zone « en jeu » et fenêtre de confirmation maison, mini design system, espace « Compte », bouton « Tester la connexion » (il **reste** en lot A, des tests le citent), Legendarium (liste de résultats gardée ouverte).
- **Lot C :** recherche unique, optimiseur fusionné (pas de renommage des deux optimiseurs en lot A : ils fusionnent au lot B/C), Clarity dans l'infobulle du perk, présentation au lancement, menu d'aide.
- Aucune écriture chez Bungie (Article II) : aucun sous-lot n'en ajoute.

## 5. Règles métier et contraintes

- **Article II :** aucune écriture chez Bungie. A4 ajoute une **lecture** automatique (une seule tentative par montage, jamais en boucle). A12 vérifie qu'« Appliquer en jeu » n'écrit rien sans confirmation.
- **Article I / scoring :** aucune règle de score touchée. Le score des builds de recette doit être identique avant et après (§6).
- **Article X / persistance :** aucune nouvelle clé de stockage, aucune clé renommée. A6 écrit uniquement par le magasin existant des simulations (`forge-armory.forge.simulations.v1`), comme aujourd'hui.
- **Article VI :** les déplacements d'interface validés par cette spec sont : retrait du tiroir Solo (A9), retrait de deux phrases (A2), ajout de la pastille de simulation (A6) et de la ligne des emplacements vides (A7) ; en A13, titre stylisé du tiroir déplié et badge des stats placé avant le bouton − (demandes d'Ory du 14/12). Aucun autre élément validé ne bouge.
- **Article VIII :** pas de dépendance nouvelle dans l'appli. En CI seulement : Python et `playwright` (pip), installés dans les jobs.
- **Pas de `window.confirm`, `alert`, `prompt`** ajoutés.

## 6. Critères d'acceptation (base du A-TESTER)

Le A-TESTER (`A-TESTER-0.9.0.pdf`, source dans `documentation/sources/`) reprend ces cases, à cocher par Ory sur le site **et** sur le `.exe`.

**Écrans de contrôle (pour A11 et les captures avant/après) :** Build Analyzer connecté avec un build complet ; Forge › Inventaire › Armes ; fenêtre Détails d'une arme ; Forge › Souhaits (perks visées ouvertes) ; onglet Load-outs + Fiche du build ; Legendarium (une page de lecture). Largeur 1 150 px (fenêtre d'Ory) et 380 px.

A0
1. ☐ La CI affiche « npm run test:logique (toutes les suites de tests/logique) ».
2. ☐ `release.yml` : `build-release` dépend de `tests-interface`, qui lance les scripts de `PORTE-RELEASE.txt` ; le job d'essai temporaire de la PR A0, limité à cette liste, a tourné vert (lien dans la PR) ; l'inventaire des scripts rouges est dans la PR.

A1
3. ☐ Aucun « tu / ton / tes » dans l'appli ; `vouvoiement.test.ts` vert.
4. ☐ Le texte d'« Enregistrer » et de « Appliquer en jeu » vouvoie.

A2
5. ☐ Plus de « (objet placeholder) », « (code brut) », note « Armor 3.0 », « NOTICE.md » à l'écran (hors écran « Configuration incomplète »).
6. ☐ Carrière : « Type d'arme préféré : non disponible » ; « Arme de poing » à la place de `weaponKillsSideArm`.
7. ☐ Legendarium : la rubrique s'affiche « ÉNERGÉTIQUES » avec accents (vérification seule ; si les accents manquent, le noter, sans correction en lot A).

A3
8. ☐ Déconnecté, Forge › Inventaire : le message a un bouton « Se connecter » qui lance la connexion.
9. ☐ Connecté sans Manifest, ouvrir Forge › Collection : « Charger les données du jeu » lance le téléchargement ; le message passe à « ⏳ … Patientez » ; la collection s'affiche toute seule à la fin.
10. ☐ Au démarrage, pendant la vérification ou la mise à jour du Manifest, aucune vue ne dit « chargez » : elles disent « patientez ».
11. ☐ Manifest en erreur (couper Internet pendant le téléchargement) : message d'échec + « Réessayer ».

A4
12. ☐ Forge › Inventaire › Armes : la liste se charge sans clic. Pareil pour Armures. Pas pour Collection ni Optimiseur.
13. ☐ Session expirée : un seul essai, message clair, le bouton « Charger mon inventaire » permet de réessayer.

A5
14. ☐ Souhaits : les perks visées s'intitulent « Colonne 1… » comme dans Détails ; aucune liste ne dépasse de sa carte à 1 150 et 380 px.
15. ☐ Inventaire illisible (session expirée) : le message ⚠️ apparaît en haut des Souhaits.

A6
16. ☐ Avec une simulation : « Voir les simulations » ouvre la Forge sur les objets simulés (filtre coché).
17. ☐ « Revenir au réel » efface perks et mods simulés, le score revient au réel ; « Annuler » (10 s) les remet ; les ajustements −/+ ne bougent pas.

A7
18. ☐ Build incomplet : la liste des emplacements vides est écrite sous le taux de remplissage.

A8
19. ☐ Échap ferme Crédits, Fiche du build, Détails, Exporter, et le tiroir Load-outs (quand aucune fenêtre n'est ouverte par-dessus) ; Tab reste dans la fenêtre ; à la fermeture, le focus revient au bouton qui l'a ouverte.
20. ☐ Avec un lecteur d'écran (Narrateur Windows), les blocs s'annoncent « Mon Build », « Recherche dans le Manifest »… et non « Titre du bloc mon-build ».

A9
21. ☐ Le tiroir « Solo sans mourir » n'apparaît plus ; le tiroir Load-outs est inchangé.

A10
22. ☐ En mode diagnostic, les boutons « mods en double » et « extraire l'artefact actif » n'apparaissent plus ; les autres sont là.

A11
23. ☐ Aucun texte plus petit que 12 px sur les écrans de contrôle (hors exceptions listées).
24. ☐ Les textes gris secondaires sont lisibles ; captures avant/après jointes à la PR.
25. ☐ Le script de cibles (A11.3) ne liste plus rien sur les écrans de contrôle, sauf les exceptions justifiées.
26. ☐ Les exports (JSON, texte, image, HTML, PDF des Souhaits) de 3 builds sont identiques avant/après.

A12
27. ☐ Les 5 parcours tournent et passent sur GitHub à chaque envoi.

A13
29. ☐ Bloc Artefact : l'icône d'élément dans le texte d'une perk (ex. « Munitions incendiaires pour fusil ») est l'icône officielle de Bungie, la même que sur les cartes d'armes.
30. ☐ « Tirs soutenu » affiche l'icône **et** « fusil automatique » ; « Rechargement à distance » affiche l'icône de l'arc (l'arme), pas celle de l'élément Cryo-électrique.
31. ☐ Le tiroir Load-outs affiche la même plaque stylisée, replié et déplié.
32. ☐ Legendarium (groupes et livres repliables), « Charger mon inventaire », palette d'icônes du tiroir et « Outils de diagnostic » : cibles d'au moins 24 px.
33. ☐ Mon Build › Statistiques du build : le badge « 🔨 simulé » apparaît à gauche du bouton − ; les boutons −/+ ne bougent pas quand il apparaît.

Global
28. ☐ Le score de 5 builds de référence (dont « Test Ergo 1 ») est identique au point près avant et après le lot.

## 7. Vérifications requises (remplies à chaque PR, puis à la livraison)

- [ ] `npx tsc -b` : 0 erreur
- [ ] `npm run test:logique` : N/N suites, M/M contrôles (préciser les suites ajoutées/modifiées ; seule exception admise : `icones.test.tsx` en local, Article III)
- [ ] `npm run build` : OK
- [ ] CI GitHub Actions verte sur la PR
- [ ] `node tests/lancer-interface.mjs` : tous les scripts passent (sortie collée dans la PR)
- [ ] Diff vs `main` limité au périmètre du sous-lot (Article V) ; liste des fichiers modifiés dans la description de la PR
- [ ] Captures avant/après des écrans concernés jointes à la PR (A3, A5, A6, A7, A8, A11, A13)
- [ ] Validation utilisateur : X/33 (à consigner dans le DEVLOG)
- [ ] Entrée DEVLOG rédigée ; ligne de `documentation/specs/INDEX.md` mise à jour ; version 0.9.0 dans `package.json` dans la PR finale `draft-ergonomie` → `main`

## 8. Risques et points d'attention

- **A11 est large (≈ 450 tailles, ≈ 140 gris).** Risque de débordement dans les tableaux denses (`OptimiseurArmures.tsx` : 36 occurrences, `SelecteurInventaire.tsx`, `PageOptimiseur.tsx`). Parade : captures à 1 150 et 380 px, PR isolée en fin de lot, annulable seule.
- **Tests qui lisent le code source** (21 séries de `tests/logique/`) : un changement de texte peut les casser. Seuls les cas listés dans chaque sous-lot sont prévus ; tout autre échec se signale avant de modifier le test.
- **Tests d'interface en CI (A0, A12)** : jamais lancés sur GitHub jusqu'ici. Un échec dû à l'environnement (bibliothèque système, police) se signale sans toucher aux assertions.
- **Focus et Échap (A8)** : deux écouteurs Échap qui réagiraient en même temps fermeraient deux fenêtres. La pile du hook et la condition `[aria-modal="true"]` du tiroir l'empêchent : à tester avec la Fiche du build ouverte depuis le tiroir, puis l'export ouvert depuis la Fiche.
- **A3 sur le site** : « Se connecter » quitte la page pour Bungie et revient à l'accueil (comportement existant).
- **A4** : un appel de plus vers Bungie à l'ouverture de la Forge (il remplace le clic). L'inventaire partagé du lot B supprimera les appels en double.
- `[À CLARIFIER: liste des statIds de Carrière sans libellé — à coller par Ory dans la PR A2 (bouton diagnostic « statIds retournés »). Sans elle, A2 se livre avec weaponKillsSideArm seul.]` — n'empêche pas de coder.
