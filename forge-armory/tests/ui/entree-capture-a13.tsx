// FR : ⚠️ AJOUT (14/12/2026, lot A, A13) - page de CAPTURES pour la PR A13 (workflow temporaire capture-a13.yml, comme mesure-a11) : 1) bloc Artefact avec les perks « Munitions incendiaires pour fusil », « Tirs soutenu » (hunters-journal) et « Rechargement à distance » (encrypted-data-disk) ; 2) tiroir Load-outs replié (bouton charte) puis déplié (en-tête) ; 3) une ligne de stat ajustée de Mon Build (badge « simulé » + boutons −/+). La page est VOLONTAIREMENT neutre : elle compile aussi sur la base d'avant (2201658). / EN: screenshot page for PR A13: artifact block, loadouts drawer collapsed/expanded, adjusted stat line of My Build. Deliberately version-agnostic.
import { createRoot } from "react-dom/client";
import SelecteurArtefact from "../../src/components/SelecteurArtefact";
import PanneauLoadouts from "../../src/components/PanneauLoadouts";
import ResumeBuild from "../../src/components/ResumeBuild";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ARTEFACTS } from "../../src/data/artefacts";
import { demoBuild } from "../../src/data/demoBuild";
import { creerFausseDb, manifestArmesDeTest, type Defs } from "../logique/fixtures/fauxManifest";

const defs: Defs = manifestArmesDeTest();
// FR : icônes « officielles » des éléments de doctrine, pour qu'`obtenirIconeElementDoctrine` rende une URL (sinon le dessin reste, même après A13.1). / EN: official element icons so that obtenirIconeElementDoctrine returns a URL.
defs["DestinyDamageTypeDefinition"] = {
  2: { enumValue: 2, displayProperties: { name: "Arc", icon: "/img/damage/arc.png" } },
  3: { enumValue: 3, displayProperties: { name: "Solaire", icon: "/img/damage/solaire.png" } },
  4: { enumValue: 4, displayProperties: { name: "Abyssal", icon: "/img/damage/abyssal.png" } },
  6: { enumValue: 6, displayProperties: { name: "Stase", icon: "/img/damage/stase.png" } },
  7: { enumValue: 7, displayProperties: { name: "Filobscur", icon: "/img/damage/filobscur.png" } },
};
const { db } = creerFausseDb(defs);

const aDisk = ARTEFACTS.find((a) => a.id === "encrypted-data-disk")!;
const aJournal = ARTEFACTS.find((a) => a.id === "hunters-journal")!;

// FR : un load-out enregistré, pour que le tiroir affiche « Loadouts (1) ». / EN: one saved loadout.
const buildDemo = structuredClone(demoBuild);
localStorage.setItem("d2-build-analyzer.loadouts.v1", JSON.stringify([{ id: "l1", nom: "Test Ergo 1", description: "", build: buildDemo, dateCreation: 1, auteur: "Test#1234" }]));

// FR : Mon Build avec un ajustement manuel sur Santé (badge « simulé » + boutons −/+). / EN: My Build with a manual adjustment on Health.
const buildAjuste = { ...structuredClone(demoBuild), ajustementsStats: { sante: 10 } };

function Page() {
  return (
    <BlocsRepliablesProvider>
      <div className="app-shell" style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "2rem", maxWidth: "1100px" }}>
        <section data-capture="bloc-artefact">
          <h2>Bloc Artefact — hunters-journal</h2>
          <SelecteurArtefact artifact={{ artifactId: aJournal.id, perkCles: [] }} elementBuild={null} onChanger={() => {}} db={db} />
          <h2>Bloc Artefact — encrypted-data-disk</h2>
          <SelecteurArtefact artifact={{ artifactId: aDisk.id, perkCles: [] }} elementBuild={null} onChanger={() => {}} db={db} />
        </section>
        <section data-capture="tiroir-loadouts" style={{ minHeight: "260px" }}>
          <PanneauLoadouts objetsPossedes={null} onChargerLoadout={() => {}} mode="tiroir" db={db} build={buildDemo} buildAvecSimulation={buildDemo} auteur="Test#1234" />
        </section>
        <section data-capture="stat-ajustee">
          <h2>Mon Build — Statistiques du build (ajustement Santé +10)</h2>
          <ResumeBuild build={buildAjuste as never} membership={{ membershipId: "1", membershipType: 3, displayName: "Test#1234" }} personnages={[{ characterId: "p1", classe: "Titan", lumiere: 2000 }]} db={db}
            onOuvrirForge={() => {}} onChangerAjustement={() => {}} onLireLore={undefined} />
        </section>
      </div>
    </BlocsRepliablesProvider>
  );
}

createRoot(document.getElementById("racine")!).render(<Page />);
(window as unknown as { __pret: boolean }).__pret = true;
