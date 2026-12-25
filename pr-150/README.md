# Captures PR #150 — C2-4b explorateur des armes (Collection › Armes)

Avant = `draft-ergonomie` (90d19e9), après = branche `draft-ergo-c2-4b-collection-armes`. Page `tests/ui` `forge.html?paliers=1`, onglet Collection › Armes.

- `*-repos-*` : au repos (avant : champ « Rechercher par nom, type ou archétype… » + 7 `<select>` + « ✕ Réinitialiser les filtres » + champ Perks + compteur « 3 armes » ; après : un seul champ, la rangée de menus, « Plus de filtres », « ✕ Tout effacer », barre « 3 armes sur 3 dans le jeu ») ;
- `*-2-etiquettes-menu-allume-*` : deux étiquettes (`élément : Solaire`, `type : "Fusil à impulsion"`) et le menu Élément ouvert (avant : texte « fusil » + selects Élément/Rareté + liste « Type d'arme » ouverte) ;
- `*-plus-de-filtres-*` : panneau « Plus de filtres » ouvert avec EXACTEMENT les trois lignes de la Collection (colonnes différentes, obtention, définitions), barre et cartes poussées dessous sans transparence (avant : pas de panneau, champ Perks avec la case « Dans des colonnes différentes » et l'étiquette « Canon X » posée) ;
- `*-perks-trouves-*` : étiquette `perk:"canon x"` → ligne cyan « Canon X » sous l'archétype de la carte « Fusil à paliers » (avant : pas de ligne sur la carte, seulement l'étiquette à côté du champ Perks) ;
- `*-jamais-obtenue-*` : « Obtenue ou non : Jamais obtenues » → seule la carte « Lance-roquettes d'essai » reste, grisée (avant : select « Obtention » = « Jamais obtenues ») ;
- `*-aucun-resultat-*` : « zzzqqq » → « Aucun objet ne correspond. » + « ✕ Tout effacer » (avant : compteur « 0 arme »).

Largeurs 1 150 px et 380 px.
