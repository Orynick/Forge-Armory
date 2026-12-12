// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - page COMMUNE des 5 parcours d'interface (spec §A12), paramétrée par l'adresse :
//   ?parcours=connexion|perks|enregistrer|equiper → l'appli complète (`DashboardPage`) avec les faux modules existants (faux oauth, faux inventaire via `window.__piecesForge`, fausse API Bungie) ;
//   ?parcours=arme → la Forge seule (`PageForge`) avec le faux Manifest sql.js (`creerFausseDb`) : filtres élément/perk et colonnes de perks de la fenêtre Détails y ont besoin ;
//   ?deconnecte=1 → session expirée simulée (faux oauth : `lireTokens()` renvoie null).
//   `window.__simulerPerk` (parcours=perks) : écrit la simulation d'une perk de « w1 » par le MÊME magasin que le clic dans Détails (`mettreAJourSimulations`) — le DashboardPage de test n'a pas de Manifest sql.js (module factice dans les pages de test), donc pas de colonnes de perks cliquables ; le clic réel dans Détails est couvert par forge.py.
// EN: common page of the 5 interface parcours, parameterized by URL.
import { createRoot } from "react-dom/client";
import DashboardPage from "../../src/pages/DashboardPage";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) : comme dans App.tsx — DashboardPage consomme lui-même useBlocRepliable, le provider doit l'englober.
import PageForge from "../../src/components/PageForge";
import { installerFauxBungie } from "./faux/bungie";
import { mettreAJourSimulations } from "../../src/lib/forge/storeSimulations";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers } from "../logique/fixtures/fauxManifest";

const params = new URLSearchParams(location.search);
const parcours = params.get("parcours") ?? "connexion";
const w = window as unknown as { __pret: boolean; __bungie: { sessionExpiree: boolean }; __piecesForge?: unknown[]; __simulerPerk?: () => void };
installerFauxBungie();
if (params.has("deconnecte")) w.__bungie.sessionExpiree = true;

const base = { stats: {}, isExotic: false, rarete: "Légendaire", icone: "" };
w.__piecesForge = [
  { ...base, itemHash: 5010, itemInstanceId: "w1", nom: "Fusil à paliers", slot: "energie", typeArme: "Fusil à impulsion", origine: "titan", equipe: true, perkHashes: [6901, 6912, 6921, 6931], perksParColonne: [{ socketIndex: 1, hash: 6901 }, { socketIndex: 2, hash: 6912 }, { socketIndex: 3, hash: 6921 }, { socketIndex: 4, hash: 6931 }] },
  { ...base, itemHash: 5001, itemInstanceId: "w2", nom: "Fusil d'essai", slot: "cinetique", typeArme: "Fusil automatique", origine: "coffre", perkHashes: [7201, 7212] },
];

if (parcours === "arme") {
  const defs = manifestArmesDeTest();
  ajouterArmeRevisionAPaliers(defs);
  const { db } = creerFausseDb(defs);
  const membership = { membershipId: "1", membershipType: 3, displayName: "Test#1234" };
  createRoot(document.getElementById("racine")!).render(
    <div className="app-shell">
      <PageForge db={db} membership={membership} />
    </div>
  );
} else {
  w.__simulerPerk = () => mettreAJourSimulations((s) => ({ ...s, armes: { ...s.armes, w1: { ...(s.armes["w1"] ?? {}), 1: { choisi: 6903, effectif: 6904 } } } }));
  createRoot(document.getElementById("racine")!).render(<BlocsRepliablesProvider><DashboardPage /></BlocsRepliablesProvider>);
}
w.__pret = true;
