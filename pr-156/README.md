# Captures PR #156 — C2-6c2 bloc compact « Trouver un objet » dans le Build Analyzer

Page de test `tests/ui` `trouver-objet.html` (`?reference=1&anglais=1&inventaire=1`, fixture de référence + base anglaise + exemplaires w9/w10).

- `analyseur-1150-bloc-replie.png` : Build Analyzer à 1 150 px, bloc « Trouver un objet » replié (titre livré par la charte) ;
- `analyseur-1150-bloc-ouvert-repos.png` : bloc ouvert au repos — barre Où/Quoi + champ + menus, aucune ligne, aucun lien, aucun chargement ;
- `analyseur-1150-collection-recherche.png` : Collection › Armes, « référence source:raid » → 2 lignes (5101, 5102 « obtenue »), lien « Voir les 2 résultats dans la Forge → » ;
- `analyseur-1150-inventaire-recherche.png` : Inventaire › Armes, « devour » → w10 (5103, perk tirée 6503 « Devour »), lieu « Titan · équipée » ;
- `forge-ouverte-par-lien-1150.png` : Forge ouverte par le lien, même texte « devour », même Où (Inventaire), 1 résultat ;
- `boutons-24px-gros-plan.png` : gros plan sur la barre Où/Quoi — 4 boutons de 24 px de haut (lisibilité à juger, spec §9) ;
- `analyseur-380-collection-recherche.png` : à 380 px, bloc + recherche « référence », sans défilement horizontal du bloc.
- `analyseur-1150-chargement.png` : correction de relecture — `?catalogueLent=1`, Collection › Armes, « référence » tapé pendant la construction du catalogue (3 s) : ligne « Chargement des armes… » (`data-compact-chargement`), **pas** de « Aucun objet ne correspond. » ;
