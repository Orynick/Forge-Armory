import type { GearPiece } from "../../../src/types/build";

export function creerInventaireVolumineux(nombre = 300): GearPiece[] {
  return Array.from({ length: nombre }, (_, index) => ({
    stats: {},
    isExotic: false,
    rarete: "Légendaire",
    icone: "/icons/x.png",
    itemHash: 5010,
    itemInstanceId: `poids-${index + 1}`,
    nom: `Arme de poids ${index + 1}`,
    slot: "energie",
    typeArme: "Fusil à impulsion",
    origine: "coffre",
    equipe: false,
    perkHashes: [6001, 6901, 6911, 6921, 6931, 6951],
    perksParColonne: [
      { socketIndex: 0, hash: 6001 },
      { socketIndex: 1, hash: 6901 },
      { socketIndex: 2, hash: 6911 },
      { socketIndex: 3, hash: 6921 },
      { socketIndex: 4, hash: 6931 },
      { socketIndex: 6, hash: 6951 },
    ],
  }) as GearPiece);
}
