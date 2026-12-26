# Captures PR #152 — C2-5b recherche et filtres dans les Souhaits

Avant = `draft-ergonomie` (4aebf83), après = branche `draft-ergo-c2-5b-souhaits`. Page `tests/ui` `forge.html` (`?souhaits&sansCompte=1` après ; 3 souhaits posés en localStorage avant, la page d'avant n'ayant pas la fixture).

- `*-repos-*` : au repos — avant : 3 sections + cartes seules, aucun champ de recherche ; après : l'explorateur des armes au-dessus (champ « Nom, type ou perk… », 7 menus, « Plus de filtres », « ✕ Tout effacer », barre « 4 armes sur 4 dans vos Souhaits »), sections identiques ;
- `*-recherche-masque-section-*` (après seulement) : « arc » → seule la section cinétique reste, compteur (1), barre « 1 arme sur 4 dans vos Souhaits » ;
- `*-plus-de-filtres-*` (après seulement) : panneau ouvert sous la rangée, UNE ligne « Perks dans des colonnes différentes » (Oui · Non) ;
- `*-aucun-resultat-*` (après seulement) : « zzzqqq » → « Aucune arme sur 4 dans vos Souhaits », « Aucun objet ne correspond. », toutes les sections masquées.

Largeurs 1 150 px et 380 px.
