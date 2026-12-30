// FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2, spec §2.7) - fonctions PURES du bloc compact « Trouver un objet » (Build Analyzer) : construction de l'objet de Collection pour « + Mon Build » / la fenêtre Détails, règle du « Où » au départ, libellé du lien vers la Forge. Testées dans tests/logique/explorateur-compact.test.ts. / EN: ⚠️ ADDED - PURE functions of the compact "Find an item" block.
import type { DefinitionHash } from "../../types/manifest";
import type { GearPiece, SlotArme, SlotArmure } from "../../types/build";

/** FR : l'objet construit depuis une définition du Manifest (Collection) : exactement ce que faisait « + Ajouter au build » de l'ancienne recherche du Manifest — PAS d'itemInstanceId (donc pas de « Transférer vers », C2-6a). / EN: the item built from a Manifest definition (Collection): exactly what the old Manifest search's "+ Add to build" did — no itemInstanceId (so no "Transfer to", C2-6a). */
export function pieceDepuisDefinition(o: { hash: DefinitionHash; nom: string; icone?: string; slot: SlotArme | SlotArmure; isExotic?: boolean }): GearPiece {
  return {
    itemHash: o.hash,
    nom: o.nom,
    icone: o.icone,
    slot: o.slot,
    stats: {},   // FR : objet non possédé -> pas de stats d'instance réelles, à 0 par défaut. / EN: not owned -> no real instance stats, defaults to 0.
    perkHashes: [],
    isExotic: !!o.isExotic,
  };
}

/** FR : règle du « Où » au départ du bloc compact (décision C2-6c2 n°2) : Inventaire si l'inventaire est chargé, sinon Collection. Tant que l'utilisateur n'a pas cliqué, le bloc suit cette règle (il peut donc passer sur Inventaire quand l'inventaire arrive après l'ouverture). / EN: the compact block's initial "Where" rule: Inventory if the inventory is loaded, else Collection. */
export function ouAuDepart(inventaireCharge: boolean): "collection" | "inventaire" {
  return inventaireCharge ? "inventaire" : "collection";
}

/** FR : libellé du lien vers la Forge : « Voir le résultat dans la Forge → » pour 1, « Voir les {N} résultats dans la Forge → » pour N. À 0, pas de lien (« Aucun objet ne correspond. » est affiché à la place par l'appelant). / EN: the Forge link label: singular for 1, plural for N. At 0, no link ("No item matches." is shown instead by the caller). */
export function libelleLienForge(n: number): string {
  return n === 1 ? "Voir le résultat dans la Forge →" : `Voir les ${n} résultats dans la Forge →`;
}
