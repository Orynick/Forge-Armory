// FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B8.4) - page d'entrée du test d'interface
// `panneau-resultat` : l'appli complète (DashboardPage dans MemoryRouter, comme
// entree-parcours) avec les faux modules Bungie et un faux Manifest sql.js.
//   `window.__pret` : prêt quand la page est montée ;
//   `window.__attendu(contexte)` : score global ATTENDU (evaluerBuild sur demoBuild + le
//     contexte demandé, poids du réglage actif par défaut) — le test compare au score affiché
//     dans le panneau ;
//   `window.__simulerPerk()` : simule une perk de « w1 » (active la pastille de simulation).
// EN: entry page of the `panneau-resultat` UI test: the full app (DashboardPage in a
// MemoryRouter, like entree-parcours) with fake Bungie modules and a fake sql.js Manifest.
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../src/styles/charte.css";   // ⚠️ AJOUT (16/12/2026, lot B, B8.4) : la page charge la charte (build.mjs l'embarque alors dans le HTML). / EN: the page loads the charter (inlined by build.mjs).
import DashboardPage from "../../src/pages/DashboardPage";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { installerFauxBungie } from "./faux/bungie";
import { mettreAJourSimulations } from "../../src/lib/forge/storeSimulations";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers } from "../logique/fixtures/fauxManifest";
import { evaluerBuild } from "../../src/lib/scoring/pillars";
import { demoBuild } from "../../src/data/demoBuild";
import { lirePonderations, poidsActifsEnFractions } from "../../src/lib/scoring/ponderations";
import { CLE_BROUILLON_MON_BUILD } from "../../src/lib/brouillonMonBuild";
import type { ContexteBuild } from "../../src/lib/scoring/stats";

const w = window as unknown as {
  __pret: boolean;
  __manifest?: unknown;
  __attendu?: (contexte: ContexteBuild) => number;
  __simulerPerk?: () => void;
};
installerFauxBungie();

const defs = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defs);
const { db } = creerFausseDb(defs);
w.__manifest = { etat: { fr: "a-jour", en: "a-jour" }, appels: [], simulations: [], db };

// ⚠️ AJOUT (16/12/2026, lot B, B8.4) : le build de départ porte une arme « w1 » (brouillon B6),
// pour que __simulerPerk active VRAIMENT la pastille de simulation (les perks simulés sont
// indexés par itemInstanceId). / EN: the starting build carries a "w1" weapon (B6 draft), so
// __simulerPerk really activates the simulation pill (simulated perks are keyed by instance id).
const buildW1 = structuredClone(demoBuild);
buildW1.armes[0] = { ...buildW1.armes[0], itemInstanceId: "w1", perkHashes: [6901, 6912], perksParColonne: [{ socketIndex: 1, hash: 6901 }, { socketIndex: 2, hash: 6912 }] };
localStorage.setItem(CLE_BROUILLON_MON_BUILD, JSON.stringify(buildW1));

w.__attendu = (contexte) => evaluerBuild({ ...buildW1, contexte }, [], db, poidsActifsEnFractions(lirePonderations())).scoreGlobal;

w.__simulerPerk = () => mettreAJourSimulations((s) => ({ ...s, armes: { ...s.armes, w1: { ...(s.armes["w1"] ?? {}), 1: { choisi: 6903, effectif: 6904 } } } }));

createRoot(document.getElementById("racine")!).render(
  <MemoryRouter>
    <ConfirmationProvider>
      <BlocsRepliablesProvider>
        <DashboardPage />
      </BlocsRepliablesProvider>
    </ConfirmationProvider>
  </MemoryRouter>
);
w.__pret = true;
