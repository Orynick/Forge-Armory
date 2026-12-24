# TÂCHES — ergonomie lot C2, sous-lot C2-2 (pièces de la charte)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C2-2026-12-24.md` — §2.1, §2.2 et §5 critères 4 et 5, dans le cadre des §3.0 à §3.2 et §6.
**Branche :** `draft-ergo-c2-2-charte`, créée depuis `origin/draft-ergonomie` (`849dbdb`). PR draft vers `draft-ergonomie`.

> But : créer les trois pièces réutilisables de la charte et convertir les cinq menus du navigateur qui restent hors des écrans refaits ultérieurement, sans changer leurs valeurs ni leurs effets.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T1 | Créer la page d'essai et la série UI `menu-choix`, ajouter la série à la porte et constater le rouge tant que les composants sont absents | `tests/ui/entree-menu-choix.tsx`, `tests/ui/menu-choix.py`, `tests/ui/PORTE-RELEASE.txt` | — | §2.2, §5.4–5 | [x] |
| T2 | Créer `MenuChoix` : bouton à équerres, liste de puces, choix simple/multiple, clavier, focus, fermeture et styles accessibles | `src/components/charte/MenuChoix.tsx`, `src/styles/charte.css` | T1 | §2.2, §5.4–5 | [x] |
| T3 | Ajouter `decouperPourAffichage` et `recomposer`, créer `ChampRecherche` avec étiquettes, retrait, retour arrière et suggestions | `src/lib/recherche/requete.ts`, `tests/logique/recherche-requete.test.ts`, `src/components/charte/ChampRecherche.tsx` | T1, T2 | §2.1–2.2 | [x] |
| T4 | Créer `PlusDeFiltres` avec panneau dans le flux, lignes à puces, compteur et mêmes règles de clavier | `src/components/charte/PlusDeFiltres.tsx`, `src/styles/charte.css` | T1, T2 | §2.2, §5.4–5 | [x] |
| T5 | Convertir les cinq menus de Load-outs, contexte, personnage, tri des Accomplissements et perks des Souhaits ; adapter les tests sans affaiblir les assertions | cinq composants listés au prompt, tests UI existants | T2 | §2.2, §5.4–5 | [x] |
| T6 | Exécuter typage, batterie logique, build, séries UI, CI et contrôles à 1 150/380 px ; vérifier instantanés et périmètre | journaux de vérification | T2 à T5 | §5.4–5, §6 | [x] |
| T7 | Consigner les chiffres et la correction sur `SelecteurArtefact.tsx`, publier les captures avant/après dans `captures/pr-NNN/`, cocher les tâches et ouvrir la PR draft | `DEVLOG.md`, présent fichier, branche `captures`, PR | T6 | §6, Article XI | [x] |
| Correction de relecture (Claude) | Préserver la frappe caractère par caractère, rendre la valeur neutre multiple exclusive et fermer les listes sur `focusout` | `requete.ts`, `ChampRecherche.tsx`, `MenuChoix.tsx`, `PlusDeFiltres.tsx`, tests logiques et UI | T1 à T7 | §2.1–2.2, §5.4–5 | [x] |
| Correction de relecture (Claude, frappe autour des étiquettes) | Conserver l'espace finale après la formation d'une étiquette précédée d'un mot libre et préserver les guillemets vides `"" x`, avec cinq simulations logiques et un contrôle UI ajoutés | `requete.ts`, `recherche-requete.test.ts`, `menu-choix.py` | Correction de relecture précédente | §2.1–2.2, §5.4–5 | [x] |

## Règles de livraison

- Aucun menu de la Forge, de Mon Inventaire, de la Recherche dans le Manifest ou de l'Optimiseur ; aucune couleur ni dépendance nouvelle ; aucun `createPortal`.
- Aucune assertion existante affaiblie ; aucun instantané du filet modifié ; aucune régénération des instantanés.
- `SelecteurArtefact.tsx` n'a aucun `<select>` : cinq menus sont convertis, pas six.
- Captures avant/après des cinq endroits, menus fermés et ouverts, et de la page d'essai, dans la branche permanente `captures`.
