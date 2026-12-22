# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-1 « infobulle de perk »

**Étape :** Analyze — voir [`../methode/README.md`](../methode/README.md) §2, étape 8.
**Fichier cible :** `documentation/specs/ANALYSE-ERGONOMIE-LOT-C1-1-2026-12-19.md`
**Documents analysés :** Spec `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` (validée) · cadrage `SPEC-ERGONOMIE-LOT-C-2026-12-19.md` §4-§5 · Tâches `TACHES-ERGONOMIE-LOT-C1-1-2026-12-19.md` · Constitution · code de `draft-ergonomie` au commit `040bb86`
**Fait par :** Vibe (codeur du sous-lot ; la spec et son Clarify ont été faits par Claude — la relecture Converge sera faite par Claude, autre assistant que le codeur).

> But : contrôler, **avant la première ligne de code**, que la spec, les tâches et le code réel disent la même chose. Règle de passage : **aucun constat « Bloquant » ouvert**.

---

## 1. Contrôles faits

1. **Couverture** : critères §5 de la spec C1 → tâches. C1-1 sert les critères 1, 3, 4, 5, 6, 7, 8, 10, 11. Le critère 2 (souris perk → bulle, clic lien Discord) est marked « A-TESTER » dans la spec ; le test UI T09 vérifie en plus le passage de la souris du perk à la bulle sans fermeture. Critère 9 (mentions des 12 endroits) et 12 (`obtenirIconesPerksArme`) : **C1-2**, hors de ce sous-lot (§3.0). Critères 13-22 : C1-4/C1-5.
2. **Périmètre** : fichiers des tâches = §3.1 « C1-1 », plus deux exceptions justifiées (page d'entrée du test UI nouveau ; mise à jour de `forge.py` rendue nécessaire par le critère 6) — voir §2 constats 1 et 2 et le tableau des exceptions des Tâches.
3. **Contradictions** : aucune trouvée entre spec §2.1/§2.2/§2.3/§3.1/§5 et le code réel. Un point de rédaction non couvert (constat 3) et deux constats de code réel (constats 4 et 5) listés ci-dessous.
4. **Code réel** (vérifié dans `040bb86`) :
   - `ColonnesPerks.tsx` : les puces portent bien un `title` construit (base + « Version améliorée » + Clarity + aperçu) et la prop `texteClarity` ; la légende `data-legende-amelioration` existe ; les textes masqués (lecteurs d'écran) sont des `<span>` `MASQUE_VISUEL` dans le contenu des puces — conservés tels quels.
   - `FenetreDetailsPiece.tsx` (l. 267-269) et `CollectionArmes.tsx` (l. 236-238) : `<ColonnesPerks … texteClarity={texteClarityPourHash} />` puis `<SectionClarity perks={perksPourClarity} />` ; `perksPourClarity` (base + améliorée dédoublonnées) est déjà calculé dans les deux fichiers — réutilisé tel quel par `LigneCreditClarity` (« même condition qu'aujourd'hui »).
   - `DescriptionClarity.tsx` : `rendreLigne` (lignes PvE/PvP, liens, séparateurs) est interne ; `SectionClarity` et l'encart repliable n'ont aucun autre appel dans `src/` (grep) — supprimables sans casse (Article VIII).
   - `useDialogueClavier.ts` : l'écouteur Échap est posé sur `document` **sans capture** (phase de bulle) — un écouteur en **phase de capture** sur `document` avec `stopPropagation` l'intercepte bien avant, seulement quand la bulle est ouverte (spec §2.1).
   - `Modale.tsx` : z-index 1100 ; fenêtre Détails : 1000 ; Collection : 50 → bulle à **1200**.
   - `main.tsx` : seul appelant de `demarrerClarity` ; `build.mjs` rend `idb` factice dans les pages de test → base Clarity en mémoire **toujours vide** dans les pages de test existantes (constat 2).
   - Textes actuels repris mot pour mot : ligne « probable » (« (probable : les données du jeu ne la nomment pas « améliorée », elle est reconnue par sa position) », `ColonnesPerks.tsx`), crédit de la bulle (« Données : Clarity (recherche communautaire, texte anglais affiché tel quel, version N) — signaler une erreur sur leur Discord », `DescriptionClarity.tsx`), liens `LIEN_SITE_CLARITY` / `LIEN_DISCORD_CLARITY` (`baseClarity.ts`).
5. **Constitution** : Article I (aucun calcul métier nouveau ; `ceQuiChangeAmelioree` ne sert qu'à l'affichage, spec §4) · Article II (lecture seule) · Article III (T01 avant T02 ; suites prévues) · Article V (exceptions listées) · Article VI (spec validée le 19/12 ; les points non couverts sont signalés ici, pas devinés) · Article VIII (encart et `SectionClarity` supprimés, plus aucun appel) · Article X (aucune clé de stockage touchée) · Article XII (PR vers `draft-ergonomie`, pas de push direct).
6. **Ordre et dépendances** : tests de logique avant le code de la fonction (T01→T02) ; `InfobullePerk` dépend de `ceQuiChangeAmelioree` et de `LignesClarity` (T02, T03→T05) ; les fenêtres dépendent du composant et de la ligne de crédit (T05-T08) ; le test UI vient après (T09).
7. **Terminologie** : « infobulle de perk » / « bulle » = `InfobullePerk` ; « ligne de crédit » des fenêtres = `LigneCreditClarity` ; « rendu des lignes » = `LignesClarity` ; « version améliorée » = `amelioree` (terme du code existant).
8. **Décisions d'Ory citées** : « i » tactile seulement (Clarify n° 3, spec §7) → `@media (hover: none)` ; « seulement ce qui change » phrase par phrase (choix de Claude, spec §2.1) → `ceQuiChangeAmelioree` ; exception élément désactivé (spec §2.1) → aucun élément désactivé dans les endroits 1-2 de C1-1 (les puces de `ColonnesPerks` ne sont jamais `disabled` ; les mods d'armure désactivés sont l'endroit 8, **C1-3**).

## 2. Constats

**Sévérité :** **Bloquant** · **Important** · **Mineur**.

| N° | Sévérité | Contrôle | Où | Constat | Correction proposée | Décision |
|---|---|---|---|---|---|---|
| 1 | Important | Périmètre / code réel | Spec §3.1 « C1-1 » ; `tests/ui/build.mjs` ; `src/main.tsx` | Le test UI nouveau (`infobulle-perk.py`) n'a pas de page d'entrée listée, or chaque script UI a son `entree-*.tsx`. Et aucune page de test n'appelle `demarrerClarity` (seul `main.tsx` le fait) tandis que `idb` y est factice : la base Clarity y est toujours vide → le critère 8 « ligne de crédit présente avec une fausse base Clarity » serait intrestable. | Créer `tests/ui/entree-infobulle-perk.tsx` : montage de `PageForge` sur faux Manifest (comme `entree-forge.tsx`), `fetch` factice qui sert `versions.json` + une fausse base Clarity au format réel, puis appel de `demarrerClarity()`. Exception de périmètre justifiée dans la PR. | Vibe (infrastructure de test, aucun comportement) |
| 2 | Important | Couverture / code réel | `tests/ui/forge.py` l. 98, 142, 150, 156 ; `tests/ui/parcours-perks.py` (Échap après clic sur une puce) | `forge.py` lit le `title` des puces (supprimé par le critère 6) ; `parcours-perks.py` attend que le premier Échap ferme la fenêtre Détails alors qu'après un clic sur une puce la bulle est ouverte au survol et que le premier Échap ferme la bulle SEULE (critère 3 validé). Ces tests de la porte passeraient au rouge sans mise à jour. | T11 : `forge.py` lit l'infobulle au survol à la place du `title` ; `parcours-perks.py` éloigne la souris avant Échap. Suite logique des critères validés, pas un changement de comportement. Constat confirmé par l'exécution : `parcours-perks.py` rouge (4/5, timeout sur la fermeture par Échap) avant correction, vert (7/7) après. | Vibe (conséquence de critères validés) |
| 3 | Mineur | Contradictions / rédaction | Spec §2.3 et §3.1 | La ligne de crédit des fenêtres est donnée mot pour mot jusqu'à « …affichés tels quels — » puis « les deux liens actuels « Clarity » et « signaler une erreur sur leur Discord » » : le **séparateur entre les deux liens** n'est pas précisé. | Retenu : « — » (esepace tiret espace), comme dans la ligne de crédit actuelle. Signalé dans la PR pour relecture. | Vibe (forme ; Ory tranche en recette si besoin) |
| 4 | Mineur | Code réel | `src/lib/clarity/clarity.ts` (`texteClarityPourHash`) | Après retrait de la prop `texteClarity` (T07), cette fonction n'aura plus aucun appel. Le fichier n'est **pas** dans le périmètre §3.1 « C1-1 ». | Laissé tel quel (Article V) ; à retirer dans un sous-lot ultérieur si plus aucun usage. `texteClarityPourInfobulle` (`baseClarity.ts`) reste testé dans `clarity.test.tsx`. | Vibe (Article V) |
| 5 | Mineur | Code réel | `tests/ui/mesure-a11.py` (script d'initialisation) | Le semis d'une fausse base Clarity dans IndexedDB y est **inerte** aujourd'hui (constat 1 : `demarrerClarity` jamais appelé dans les pages de test, `idb` factice). | T10 : adapter la mesure de la fenêtre Détails pour ouvrir la bulle d'une puce (l'encart devient la bulle) et mettre le commentaire à jour ; ne pas prétendre que le semis alimente la bulle. Le vrai test « fausse base Clarity » est porté par T09. | Vibe (forme du script de mesure) |
| 6 | Mineur | Couverture | Spec §5.2 | Critère 2 marqué « (A-TESTER) » : pas de test UI exigé. | T09 vérifie quand même le passage souris perk → bulle sans fermeture (une assertion de plus dans le fichier prévu), le clic du lien Discord restant en recette Ory. | Vibe |

## 3. Bilan

- Critères d'acceptation du sous-lot C1-1 : **9** (1, 3, 4, 5, 6, 7, 8, 10, 11), couverts par une tâche : **9** (100 %). Critère 2 : recette Ory + assertion partielle en T09. Critères 9 et 12 : C1-2 (hors sous-lot, §3.0).
- Constats : **0** bloquant, **2** importants (tous deux avec correction planifiée en tâche), **4** mineurs.
- **Verdict :** ✅ prêt à coder (0 bloquant ouvert).

## 4. Suite donnée

- Constats 1 et 2 → tâches T09 (page d'entrée) et T11 (`forge.py`), exceptions de périmètre consignées dans les Tâches et à justifier dans la PR.
- Constat 3 → séparateur « — » retenu, signalé dans la PR.
- Constats 4 et 5 → documentés ci-dessus et dans la PR ; aucun changement hors périmètre.
- Analyse du 19/12/2026, avant la première ligne de code. Si la spec ou les tâches changent de façon notable, l'analyse sera refaite (nouveau fichier).
