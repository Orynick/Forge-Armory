// FR : ⚠️ AJOUT (15/12/2026, lot B, B1) - page de CAPTURES pour la PR B1 (workflow temporaire capture-b1.yml) : une carte de load-out en mode page (option A : noms sous les icônes, « Équiper en jeu » doré en dernier). La page est neutre : elle compile aussi sur la base d'avant (62178fb). / EN: screenshot page for PR B1: a loadout card in page mode.
import { createRoot } from "react-dom/client";
import PanneauLoadouts from "../../src/components/PanneauLoadouts";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { demoBuild } from "../../src/data/demoBuild";
import { creerFausseDb, manifestArmesDeTest } from "../logique/fixtures/fauxManifest";

const { db } = creerFausseDb(manifestArmesDeTest());
const buildDemo = structuredClone(demoBuild);
localStorage.setItem("d2-build-analyzer.loadouts.v1", JSON.stringify([{ id: "l1", nom: "Test Ergo 1", description: "Build de recette", build: buildDemo, dateCreation: 1, auteur: "Test#1234" }]));

createRoot(document.getElementById("racine")!).render(
  <ConfirmationProvider>
    <BlocsRepliablesProvider>
      <div className="app-shell" style={{ padding: "1rem", maxWidth: "900px" }}>
        <PanneauLoadouts objetsPossedes={null} onChargerLoadout={() => {}} membership={{ membershipId: "1", membershipType: 3, displayName: "Test#1234" }} mode="page" db={db} build={buildDemo} buildAvecSimulation={buildDemo} auteur="Test#1234" />
      </div>
    </BlocsRepliablesProvider>
  </ConfirmationProvider>
);
(window as unknown as { __pret: boolean }).__pret = true;
