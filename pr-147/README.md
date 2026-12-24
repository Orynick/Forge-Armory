# Captures PR #147 — C2-4a explorateur des armes (Inventaire › Armes)

Avant = `draft-ergonomie` (5de3b40), après = branche `draft-ergo-c2-4a-inventaire-armes`. Page `tests/ui` `forge.html?inventaire=1&faconnees=1`, onglet Inventaire › Armes.

- `*-repos-*` : au repos ;
- `*-2-etiquettes-menu-allume-*` : deux étiquettes (`élément : Solaire`, `perk : Frénésie`) et le menu Élément allumé (avant : select Élément + texte « fusil ») ;
- `*-plus-de-filtres-*` : panneau « Plus de filtres » ouvert (avant : case « Seulement les armes façonnées » cochée) ;
- `*-aucun-resultat-*` : « Aucun objet ne correspond. » + second « ✕ Tout effacer » (avant : « aucune ne correspond » dans le compteur).

Largeurs 1 150 px et 380 px : à 380 px, la rangée de filtres passe à la ligne sans débordement.
