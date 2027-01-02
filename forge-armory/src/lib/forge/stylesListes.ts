// FR : ⚠️ AJOUT (23/10/2026, audit) - styles et couleurs PARTAGÉS des quatre
// fenêtres « liste » (InventaireArmes, InventaireArmures, CollectionArmes,
// CollectionArmures) : `styleChamp` et `couleurRarete` y étaient copiés
// À L'IDENTIQUE. `couleurRarete` accepte une pièce d'équipement (GearPiece)
// OU un élément de catalogue ({ estExotique, rarete }) : les deux formes
// partagent la même règle (exotique = or, légendaire = violet, sinon gris).
// EN: ⚠️ ADDED - styles and colors SHARED by the four "list" windows:
// `styleChamp` and `couleurRarete` were copied IDENTICALLY in all four.

type AvecRarete = { estExotique?: boolean; isExotic?: boolean; rarete?: string };

/**
 * FR : couleur de bordure selon la rareté : exotique = or (#ceae33),
 * légendaire = violet (#7a4fa3), sinon gris (#4a4f5c).
 * EN: border color by rarity: exotic = gold, legendary = purple, else grey.
 */
export function couleurRarete(p: AvecRarete): string {
  const exotique = p.estExotique ?? p.isExotic ?? false;
  return exotique ? "#ceae33" : p.rarete === "Légendaire" ? "#7a4fa3" : "#4a4f5c";
}
