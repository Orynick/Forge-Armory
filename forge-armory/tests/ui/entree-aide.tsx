// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-2) - vrai DashboardPage avec AideProvider et faux modules Bungie pour tester la fenêtre d'aide sur les cinq vues.
// EN: ADDED - real DashboardPage with AideProvider and fake Bungie modules for testing help on all five views.
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../src/styles/charte.css";
import DashboardPage from "../../src/pages/DashboardPage";
import { AideProvider, useAide, type CibleAide } from "../../src/components/AideContexte";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import MessageDefaut from "../../src/components/MessageDefaut";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - `?messages=1` rend deux vrais MessageDefaut (avec et sans action) pour tester leurs liens d'aide.
// EN: `?messages=1` renders two real MessageDefaut components (with and without action) to test their help links.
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

function MessagesTest() {
  return (
    <main data-messages-test="" style={{ maxWidth: "900px", margin: "1rem auto", display: "grid", gap: "1rem" }}>
      <MessageDefaut code="FA-CNX-01" detail="SessionExpiree de test C3-3" actions={{ "Se reconnecter": () => {} }} />
      <MessageDefaut code="FA-MAN-05" detail="Message info de test C3-3" />
    </main>
  );
}

createRoot(document.getElementById("racine")!).render(
  <MemoryRouter>
    <ConfirmationProvider>
      <AideProvider>
        {params.has("messages") && <MessagesTest />}
        <SondeAide />
        <BlocsRepliablesProvider>
          <DashboardPage />
        </BlocsRepliablesProvider>
      </AideProvider>
    </ConfirmationProvider>
  </MemoryRouter>
);
w.__pret = true;
