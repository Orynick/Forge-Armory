import { createRoot } from "react-dom/client";
import "../../src/styles/charte.css";
import FenetreDetailsPiece from "../../src/components/FenetreDetailsPiece";
import Souhaits from "../../src/components/Souhaits";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { CLE_STOCKAGE } from "../../src/lib/souhaits/stockage";
import type { GearPiece } from "../../src/types/build";

const piece = {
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

const racine = createRoot(document.getElementById("racine")!);
if (cas === "aide") {
  racine.render(<ConfirmationProvider><Souhaits membership={null} db={null} /></ConfirmationProvider>);
} else {
  racine.render(
    <ConfirmationProvider>
      <FenetreDetailsPiece db={null} piece={piece} onFermer={() => undefined} onOuvrirForge={() => undefined} />
    </ConfirmationProvider>,
  );
}
(window as unknown as { __pret: boolean }).__pret = true;
