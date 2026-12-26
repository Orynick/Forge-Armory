# Captures PR #154 — C2-6b noms et effets anglais des perks dans la recherche

Avant = sans base anglaise (`?reference=1` seul), après = base anglaise chargée (`?reference=1&anglais=1`). Page `tests/ui` `forge.html`, Collection › Armes, étiquette `perk:rampage` posée.

- `avant/collection-perk-rampage-*` : « perk:rampage » sans `dbEn` → « Aucune arme sur 7 dans le jeu », « Aucun objet ne correspond. » (rien ne change sans la base anglaise) ;
- `apres/collection-perk-rampage-*` : avec `dbEn` → « 5 armes sur 7 dans le jeu », 5 cartes (5101, 5102, 5103, 5104, 5106 ; 5105 hors Collections écartée par défaut), chaque carte porte la ligne cyan « perks trouvés » avec le NOM ANGLAIS affiché **« Rampage »** (clé EN 6501), pas la clé normalisée.

Largeurs 1 150 px et 380 px.
