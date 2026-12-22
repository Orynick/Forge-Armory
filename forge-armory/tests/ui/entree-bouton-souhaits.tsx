import { createRoot } from "react-dom/client";
import { useState } from "react";
import "../../src/styles/charte.css";
import FenetreDetailsPiece from "../../src/components/FenetreDetailsPiece";
import Souhaits from "../../src/components/Souhaits";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { CLE_STOCKAGE } from "../../src/lib/souhaits/stockage";
import type { GearPiece } from "../../src/types/build";
import { ajouterArmeRevisionAPaliers, creerFausseDb, manifestArmesDeTest } from "../logique/fixtures/fauxManifest";

const pieceSansManifest = {
  stats: {},
  isExotic: false,
  rarete: "Légendaire",
  icone: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
  itemHash: 5010,
  itemInstanceId: "w1",
  nom: "Fusil à paliers",
  slot: "energie",
  typeArme: "Fusil à impulsion",
  origine: "coffre",
  equipe: true,
  perkHashes: [6901],
  perksParColonne: [{ socketIndex: 1, hash: 6901 }],
  plugsDisponiblesParColonne: {},
} as GearPiece;

const basePieceReelle = {
  stats: {},
  isExotic: false,
  rarete: "Légendaire",
  icone: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
  itemHash: 5010,
  nom: "Fusil à paliers",
  slot: "energie",
  typeArme: "Fusil à impulsion",
  origine: "coffre",
  plugsDisponiblesParColonne: {},
};

const pieceReelle = {
  ...basePieceReelle,
  itemInstanceId: "w1",
  equipe: true,
  perkHashes: [6901, 6912, 6921, 6931, 6941],
  perksParColonne: [
    { socketIndex: 1, hash: 6901 },
    { socketIndex: 2, hash: 6912 },
    { socketIndex: 3, hash: 6921 },
    { socketIndex: 4, hash: 6931 },
    { socketIndex: 5, hash: 6941 },
  ],
} as GearPiece;

const pieceCollection = {
  ...basePieceReelle,
  equipe: false,
  perkHashes: [],
  perksParColonne: [],
} as GearPiece;

const defs = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defs);
const { db } = creerFausseDb(defs);

const params = new URLSearchParams(location.search);
const cas = params.get("cas") ?? "absent";
localStorage.removeItem(CLE_STOCKAGE);
if (cas === "autre-roll" || cas === "meme-roll") {
  localStorage.setItem(CLE_STOCKAGE, JSON.stringify({
    version: 1,
    souhaits: [{
      id: "s1",
      hashArme: 5010,
      nomArme: "Fusil à paliers",
      categorie: "energie",
      perksVisées: { 1: cas === "autre-roll" ? 9999 : 6901 },
      ajouteLe: "2026-12-22T00:00:00.000Z",
    }],
  }));
}
if (cas === "reel-autre-roll") {
  localStorage.setItem(CLE_STOCKAGE, JSON.stringify({
    version: 1,
    souhaits: [{
      id: "s1",
      hashArme: 5010,
      nomArme: "Fusil à paliers",
      categorie: "energie",
      perksVisées: { 1: 6903, 2: 6912, 3: 6921, 4: 6931 },
      ajouteLe: "2026-12-22T00:00:00.000Z",
    }],
  }));
}

function HoteDetails({ piece, avecManifest }: { piece: GearPiece; avecManifest: boolean }) {
  const [ouvert, setOuvert] = useState(true);
  const fenetre = window as unknown as { __fermerDetails: () => void; __rouvrirDetails: () => void };
  fenetre.__fermerDetails = () => setOuvert(false);
  fenetre.__rouvrirDetails = () => setOuvert(true);
  return <ConfirmationProvider>{ouvert ? <FenetreDetailsPiece db={avecManifest ? db : null} piece={piece} onFermer={() => setOuvert(false)} onOuvrirForge={() => undefined} /> : null}</ConfirmationProvider>;
}

const racine = createRoot(document.getElementById("racine")!);
if (cas === "aide") {
  racine.render(<ConfirmationProvider><Souhaits membership={null} db={null} /></ConfirmationProvider>);
} else if (cas === "reel-absent" || cas === "reel-autre-roll") {
  racine.render(<HoteDetails piece={pieceReelle} avecManifest={true} />);
} else if (cas === "collection") {
  racine.render(<HoteDetails piece={pieceCollection} avecManifest={true} />);
} else {
  racine.render(<HoteDetails piece={pieceSansManifest} avecManifest={false} />);
}
(window as unknown as { __pret: boolean }).__pret = true;
