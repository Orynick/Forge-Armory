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
- Les **14 captures PC « avant »** (sept endroits, fermés et ouverts) sont dans `documentation/specs/apercus/c1-8/avant/` (`/tmp/c1-8-captures-avant.log`). Les captures « après » utiliseront les mêmes entrées et le même viewport 1 400 × 1 600.
