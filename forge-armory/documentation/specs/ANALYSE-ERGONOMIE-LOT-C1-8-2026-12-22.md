# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-8 (infobulle unique)

**Étape :** Analyze — voir [`../methode/README.md`](../methode/README.md) §2, étape 8.
**Documents analysés :** mission C1-8 et décisions/mesures d'Ory et Claude du 22/12/2026 · spec C1 · Tasks C1-8 · Constitution · fiche `BUG-BLOCAGE-CHARGEMENT-2026-12-19.md` · code de `origin/draft-ergonomie` au commit `8842359`.
**Fait par :** Vibe (codeur) — relecture Converge par Claude sur la PR.

> But : contrôler avant la première ligne de code de production que la spec, les tâches et le code réel disent la même chose. Règle de passage : aucun constat bloquant ouvert.

---

## 1. Contrôles faits avant le code

1. **Cause à prouver** : les 4 872 déclencheurs mesurés par Claude, dont 4 821 dans Mon Inventaire, et les environ 20 crochets React par `InfobullePerk` sont la cause probable. Le nouveau test doit établir le lien par les comptes d'éléments et les médianes avant/après sur le même faux inventaire ; aucune cause n'est présentée comme déjà prouvée par la seule inspection.
2. **Architecture** : un gestionnaire au niveau du module retiendra déclencheur, contenu, mode et minuteurs. `InfobulleGlobale`, monté une fois dans `App`, rendra le portail dans `document.body` avec un `id` stable. Les pages de test qui montent les composants hors `App` monteront aussi cette unique bulle ; les 13 appelants de production restent inchangés.
3. **Wrapper léger** : `InfobullePerk` conservera `children`, `perk?` et `texte?`, sans aucun crochet React. Sur PC, `cloneElement` rendra l'enfant seul avec `data-infobulle-declencheur` et les gestionnaires composés ; sur `(hover: none)`, l'enveloppe et le bouton « i » existants seront conservés. `aria-describedby` sera posé/restauré directement sur le DOM par le gestionnaire.
4. **Comportement inchangé** : les délais 300/150 ms, la bulle attrapable, les modes souris/clavier/doigt, Échap en capture seulement pendant l'ouverture, le toucher ailleurs, la position et les exclusions désactivées restent ceux de §2.1. Un `MutationObserver` ne sera actif que pendant l'ouverture pour fermer si le déclencheur devient déconnecté.
5. **Contenu paresseux** : `ContenuPerk` et son abonnement Clarity seront montés seulement dans la bulle globale ouverte ; `texte` restera un `ReactNode` rendu tel quel.
6. **Couverture** : critère 25 → T02/T03/T04/T05/T06/T07 ; critère 26 → T08/T09 pour les preuves Vibe, la mesure Chrome après fusion restant explicitement à Claude. Le contrôle source de l'absence de crochets complète le test UI de poids.
7. **Tests existants** : `infobulle-doctrine.py` n'existe pas ; la Doctrine et l'Artefact sont couverts par les parties I/J de `infobulle-perk.py` et son entrée `entree-infobulle-doctrine.tsx`. Il n'y aura donc pas de faux fichier créé : ces contrôles existants devront rester verts sans perte de portée.
8. **Constitution** : Articles I/II (aucun calcul métier ni écriture Bungie), III (contrôle de logique ajouté), V (fichiers listés), VI (aucun texte ou style validé changé), VIII (un gestionnaire et un composant global, pas de worker ni refonte), IX (vrais composants Playwright), X (aucune donnée utilisateur touchée), XIII (fiche et rouge avant correctif).

## 2. Constats

| N° | Sévérité | Constat | Correction | Décision |
|---|---|---|---|---|
| 1 | Important | La fiche ne contient pas encore les §1.7 et §1.8 cités par la mission | Ajouter les mesures fournies par Claude, distinctes des mesures locales à venir | Résolu dans T01 |
| 2 | Important | Supprimer l'enveloppe PC peut modifier la mise en page de grilles ou de lignes flex qui la utilisaient comme item | Captures fermées/ouvertes des sept endroits avant/après et comparaison pixel ; `index.css` seulement si une différence est mesurée | Résolu par T03/T07 |
| 3 | Important | Les pages de test hors `App` ne monteraient plus aucune bulle après le déplacement du portail | Ajouter `<InfobulleGlobale />` une fois dans chaque entrée concernée, sans toucher les appelants de production | Résolu dans T05 |
| 4 | Mineur | La mission cite `infobulle-doctrine.py`, absent du dépôt | Couvrir Doctrine/Artefact par les parties I/J existantes de `infobulle-perk.py` et le nommer ainsi dans la PR | Résolu dans Analyze |
| 5 | Mineur | L'aperçu `infobulle-unique-option1.png` annoncé n'est pas présent dans les fichiers reçus | Ne pas inventer de substitut ; la décision textuelle est complète et le code pourra être relu. L'image originale reste à joindre par Ory si elle doit être archivée | Documenté, sans question de comportement ouverte |

## 3. Bilan

- Critères d'acceptation : **2** (25–26), couverts par des tâches de test et de code : **2 (100 %)**, la mesure Chrome du 26 restant ouverte pour Claude après fusion.
- Constats : **0 bloquant ouvert**, **3 importants avec correction planifiée**, **2 mineurs documentés**.
- **Verdict : ✅ prêt à écrire les tests puis à coder**, sans question de comportement ouverte.

## 4. Suite donnée

- T01 ajoute la clôture C1-7, la décision et les critères C1-8, les mesures §1.7/§1.8 et le présent plan avant tout code de production.
- **Rouge constaté sur le worktree détaché à `8842359`, sans correctif de production** : logique `infobulle-perk.test.ts` **14/15** (`/tmp/c1-8-rouge-8842359-logique.log`) ; UI `infobulle-poids.py` **7/10** (`/tmp/c1-8-rouge-8842359-poids.log`). Les trois échecs UI sont les 2 100 boutons « i » sur PC, les 2 100 enveloppes et le compte **12 703 éléments contre 8 503 de référence**. Cinq montages : **158,50, 142,70, 321,60, 207,90, 189,40 ms**, médiane **189,40 ms**, sans seuil bloquant. Le tactile est vert.
- Les **14 captures PC « avant »** (sept endroits, fermés et ouverts) et les 14 « après » sont archivées sur la branche **`vibe/c1-8-captures`**, commit **`83bd8f0`** : [dossier avant](https://github.com/Orynick/Forge-Armory/tree/83bd8f05d1639ed4202f96d2709b8ced67099abd/forge-armory/documentation/specs/apercus/c1-8/avant) et [dossier après](https://github.com/Orynick/Forge-Armory/tree/83bd8f05d1639ed4202f96d2709b8ced67099abd/forge-armory/documentation/specs/apercus/c1-8/apres), sous `forge-armory/documentation/specs/apercus/c1-8/`. Les captures « après » utilisent les mêmes entrées, le même viewport 1 400 × 1 600 et le même navigateur ; le résultat final est consigné au §5.

## 5. Résultats après implémentation (22/12/2026)

- **Périmètre respecté** : les **13 appelants JSX** de `InfobullePerk` sont inchangés. La production ne touche que `App.tsx` (montage de l'unique bulle), `InfobullePerk.tsx`, le nouveau `InfobulleGlobale.tsx` et les règles de mise en page indispensables dans `index.css`.
- **Cause mesurée sur le même faux inventaire** : sur `8842359`, le test UI est rouge à **7/10**, avec **12 703 éléments**, **2 100 enveloppes**, **2 100 boutons « i »** et une médiane de **189,40 ms**. Après correctif, il est vert à **10/10**, avec **8 503 éléments**, **0 enveloppe**, **0 « i »** et une médiane finale de **135,30 ms** (`/tmp/c1-8-rouge-8842359-poids.log`, `/tmp/c1-8-final-infobulle-poids.log`). Soit **4 200 éléments retirés (−33,1 %)** et **54,10 ms de médiane en moins (−28,6 %)** sur cette fixture ; ces chiffres locaux n'ont aucun seuil bloquant et ne remplacent pas la mesure Chrome d'Ory.
- **DOM final vérifié** : PC = **2 100 déclencheurs, 0 enveloppe, 0 « i »** ; tactile = **2 100 déclencheurs, 2 100 enveloppes, 2 100 « i »**, avec ouverture par le « i ». L'attribut `data-infobulle-declencheur` n'est posé qu'une fois par déclencheur dans chaque mode.
- **Comportement conservé** : logique ciblée **15/15** ; `infobulle-perk.py` **109/109**, Doctrine et Artefact inclus, avec le nouveau cas « fenêtre fermée → bulle libérée » ; `infobulle-build-analyzer.py` **38/38** ; `forge.py` **63/63**. Aucun contenu, délai, mode d'ouverture, position ou comportement de clic validé n'a été changé.
- **Captures pixel** : les sept endroits, fermés et ouverts, donnent **14/14 comparaisons strictement identiques**, confirmées sur deux passes (`/tmp/c1-8-captures-scale2.log`, `/tmp/c1-8-captures-scale2-confirmation.log`). Les 28 images sont sur **`vibe/c1-8-captures`**, commit **`83bd8f05d1639ed4202f96d2709b8ced67099abd`** : [avant](https://github.com/Orynick/Forge-Armory/tree/83bd8f05d1639ed4202f96d2709b8ced67099abd/forge-armory/documentation/specs/apercus/c1-8/avant) et [après](https://github.com/Orynick/Forge-Armory/tree/83bd8f05d1639ed4202f96d2709b8ced67099abd/forge-armory/documentation/specs/apercus/c1-8/apres) ; elles sont retirées de l'arbre de la branche de code sans réécriture d'historique. Les essais à `deviceScaleFactor=1` laissaient des résidus de rasterisation de ±1 par canal sur des bords fractionnaires, y compris entre témoins à code identique ; la comparaison retenue utilise donc **`deviceScaleFactor=2`**, viewport CSS 1 400 × 1 600, dans le même navigateur pour l'avant et l'après. Ce choix est documenté plutôt que de présenter les essais à échelle 1 comme validés.
- **Vérifications locales** : `npx tsc -b` **0 erreur**, batterie logique **91/91 suites, 1838/1838 contrôles**, `npm run build` **OK**. Porte UI en mode CI, répartie en quatre lots pour le sandbox : **49/49 séries, 1263/1263 contrôles** ; cinq parcours **5/5 séries, 43/43 contrôles**. Journaux `/tmp/c1-8-logique-complete-final.log`, `/tmp/c1-8-build-final.log`, `/tmp/c1-8-porte-final-lot-*.log`, `/tmp/c1-8-parcours-final.log`.
- **CI GitHub verte sur le head de code `7c1e429`**, deux contrôles sur push et `pull_request`, journaux lus (runs `50955031827` / `50955074044`) : logique **91/91 suites, 1838/1838 contrôles** ; `infobulle-perk` **109/109**, `infobulle-poids` **10/10**, Build Analyzer **38/38**, porte **49/49 séries, 1263/1263 contrôles**, parcours **5/5 séries, 43/43 contrôles**. Compteurs reportés dans la PR draft **#130** ; tout head documentaire ultérieur est revérifié séparément.
- **Relecture Converge tour n° 1 sur `b33050b`** : le nouveau contrôle de `matchMedia` est rouge à **10/11** avec **2 100 appels** au montage (`/tmp/c1-8-relecture-rouge-matchmedia.log`). Après création paresseuse et unique de `requeteTactile`, il est vert à **11/11** avec **1 appel** (`/tmp/c1-8-relecture-vert-matchmedia.log`). Vérifications du correctif : `npx tsc -b` **0 erreur**, logique **91/91 suites, 1838/1838 contrôles**, build **OK**, `infobulle-perk` **109/109**, Build Analyzer **38/38**. La CI du head de correction reste à constater dans la PR #130.
- **Limites ouvertes** : seconde relecture Converge de Claude à venir, mesure Chrome après fusion et retour A-TESTER d'Ory ouverts. Aucun verdict « convergé » et aucune mesure Claude après correctif ne sont revendiqués par Vibe.
