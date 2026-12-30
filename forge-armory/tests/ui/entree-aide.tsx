// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-2) - vrai DashboardPage avec AideProvider et faux modules Bungie pour tester la fenêtre d'aide sur les cinq vues.
// EN: ADDED - real DashboardPage with AideProvider and fake Bungie modules for testing help on all five views.
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../src/styles/charte.css";
import DashboardPage from "../../src/pages/DashboardPage";
import { AideProvider, useAide, type CibleAide } from "../../src/components/AideContexte";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { LEXIQUE } from "../../src/data/aide";
import { ORDRE_PILIERS } from "../../src/data/piliers";
import { chercherDansAide } from "../../src/lib/aide/rechercheAide";
import { POIDS_PILIERS } from "../../src/lib/scoring/pillars";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers } from "../logique/fixtures/fauxManifest";
import { installerFauxBungie } from "./faux/bungie";

const params = new URLSearchParams(location.search);
const w = window as unknown as {
  __pret: boolean;
  __bungie: { sessionExpiree: boolean; deconnecte?: boolean };
  __manifest?: unknown;
  __WEB__?: boolean;
  __nbResultatsFabriquee: number;
  __poidsPiliers: typeof POIDS_PILIERS;
  __ordrePiliers: typeof ORDRE_PILIERS;
  __termesLexique: string[];
  __ouvrirAide: (cible?: CibleAide) => void;
};
installerFauxBungie();
if (params.has("deconnecte")) w.__bungie.deconnecte = true;
w.__WEB__ = !params.has("hors-site");
w.__nbResultatsFabriquee = chercherDansAide("fabriquée").resultats.length;
w.__poidsPiliers = POIDS_PILIERS;
w.__ordrePiliers = ORDRE_PILIERS;
w.__termesLexique = [...LEXIQUE].sort((a, b) => a.terme.localeCompare(b.terme, "fr")).map((entree) => entree.terme);

const definitions = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(definitions);
w.__manifest = { etat: { fr: "a-jour", en: "a-jour" }, appels: [], simulations: [], db: creerFausseDb(definitions).db };

function SondeAide() {
  const { ouvrir } = useAide();
  w.__ouvrirAide = ouvrir;
  return null;
}

createRoot(document.getElementById("racine")!).render(
  <MemoryRouter>
    <ConfirmationProvider>
      <AideProvider>
        <SondeAide />
        <BlocsRepliablesProvider>
          <DashboardPage />
        </BlocsRepliablesProvider>
      </AideProvider>
    </ConfirmationProvider>
  </MemoryRouter>
);
w.__pret = true;
