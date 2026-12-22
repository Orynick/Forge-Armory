// FR : ⚠️ AJOUT (18/12/2026, lot B, finitions) - page de test du SÉLECTEUR D'ARTEFACT (src/components/SelecteurArtefact.tsx) : le VRAI composant + la VRAIE charte, un artefact fixé avec 7 perks placés (2×Tier 1, 3×Tier 2, 2×Tier 3 → les 7 emplacements remplis). Aucun appel réseau réel. Depuis la racine : node tests/ui/build.mjs artefact && python3 tests/ui/artefact.py
// EN: ⚠️ ADDED (18/12/2026, lot B, finitions) - ARTIFACT SELECTOR test page: the REAL component + REAL charter, one artifact set with 7 perks placed (fills all 7 slots). No real network call.
import "../../src/styles/charte.css";
import { createRoot } from "react-dom/client";
import { useState } from "react";
import SelecteurArtefact, { clePerk } from "../../src/components/SelecteurArtefact";
import InfobulleGlobale from "../../src/components/InfobulleGlobale";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import type { ArtifactSelection } from "../../src/types/build";

const ID = "encrypted-data-disk";
// 7 perks placés : 2×T1, 3×T2, 2×T3 (remplit les 7 emplacements, plafonds [1,1,2,2,2,3,3]). / EN: 7 placed perks fill all 7 slots.
const PERKS: Array<[number, string]> = [
  [1, "Profiter de l'avantage"],
  [1, "Synthèse cinétique"],
  [2, "Diélectrique"],
  [2, "Spécialiste des armures"],
  [2, "Energie de contre"],
  [3, "Orbes élémentaires : cryo-électriques"],
  [3, "Rupture cinétique"],
];

function App() {
  const [artifact, setArtifact] = useState<ArtifactSelection>({
    artifactId: ID,
    perkCles: PERKS.map(([t, nom]) => clePerk(ID, t, nom)),
  });
  return (
    <div className="app-shell" style={{ maxWidth: 760, margin: "1rem auto", padding: "0 1rem" }}>
      <BlocsRepliablesProvider>
        <SelecteurArtefact artifact={artifact} elementBuild="arc" onChanger={setArtifact} />
      </BlocsRepliablesProvider>
      <InfobulleGlobale />
    </div>
  );
}
createRoot(document.getElementById("racine")!).render(<App />);
(window as unknown as { __pret: boolean }).__pret = true;
