# Captures PR #151 — C2-5a explorateur des armures (Inventaire › Armures et Collection › Armures)

Avant = `draft-ergonomie` (cb8d2c2), après = branche `draft-ergo-c2-5a-forge-armures`. Page `tests/ui` `forge.html` (`?inventaire=1&armures=1` pour l'Inventaire, `?armures=1` pour la Collection), partie Armures.

- `*-repos-*` : au repos (avant : champ « Rechercher par nom ou ensemble… » + 5 `<select>` + 2 cases + compteur « 4 armures » ; après : un seul champ « Nom ou ensemble… », les 4 menus, « Plus de filtres », « ✕ Tout effacer », barre « 4 armures sur 4 dans l'inventaire » / « … dans le jeu ») ;
- `*-menu-etiquette-*` : étiquette `effet:deux` posée + menu « Classe » ouvert (avant : texte « bastion » + select Classe ouvert) ;
- `*-plus-de-filtres-*` : panneau « Plus de filtres » ouvert — Inventaire : [simulation, doublons, lieu] ; Collection : [obtention, definitions] (avant : pas de panneau, la rangée des filtres) ;
- `*-aucun-resultat-*` : « zzzqqq » → « Aucune armure sur 4 … » + « Aucun objet ne correspond. » + « ✕ Tout effacer ».

Largeurs 1 150 px et 380 px.
