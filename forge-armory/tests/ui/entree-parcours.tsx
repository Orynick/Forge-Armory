// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - page COMMUNE des 5 parcours d'interface (spec §A12), paramétrée par l'adresse :
//   ?parcours=connexion|enregistrer|perks → l'appli complète (`DashboardPage` dans `BlocsRepliablesProvider`, comme App.tsx) avec les faux modules ; `?deconnecte=1` → session expirée simulée ;
//   ?parcours=arme → la Forge seule (`PageForge`) avec le faux Manifest sql.js (`creerFausseDb`) : filtres perks, colonnes de perks de la fenêtre Détails et bouton « Appliquer en jeu » y ont besoin.
//   ?parcours=equiper → le vrai « Trouver un objet » (`ExplorateurCompact` au-dessus du VRAI `InventairePartageProvider`) : il passe db + membership à la fenêtre Détails, donc « Appliquer en jeu » fonctionne (⚠️ CHANGÉ 01/01/2027, nettoyage N4b-6 : SelecteurInventaire n'est plus monté).
//   ⚠️ CHANGÉ (17/12/2026, lot B, B12b) : `perks` rejoint l'appli complète (la pastille de simulation vit dans le panneau Résultat de Mon Build) ; un brouillon « Mon Build » portant l'arme w1 est semé pour ce parcours, sinon la simulation de la Forge n'activerait pas la pastille (perks simulés indexés par itemInstanceId). / EN: perks joins the full app; a draft carrying w1 is seeded so the Forge simulation really activates the pill.
//   `window.__simulerPerk` : écrit la simulation d'une perk de « w1 » par le MÊME magasin que le clic dans Détails (`mettreAJourSimulations`) ; `window.__sims` : sonde du magasin (composant `SondeSims`).
// EN: common page of the 5 interface parcours, parameterized by URL.
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";   // ⚠️ AJOUT (15/12/2026, ergonomie lot B, B6.1) : DashboardPage lit la vue dans le chemin (useLocation/useNavigate) — il faut un routeur autour, même en page de test. / EN: DashboardPage reads the view from the path (useLocation/useNavigate) — it needs a router around it, even in a test page.
import "../../src/styles/charte.css";   // ⚠️ AJOUT (16/12/2026, lot B, B7, revue #97) : la page charge la charte (build.mjs l'embarque alors dans le HTML) — captures avec encarts à équerres. / EN: the page loads the charter (inlined by build.mjs).
import DashboardPage from "../../src/pages/DashboardPage";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";   // ⚠️ AJOUT (15/12/2026, lot B, B1) : les parcours passent par la confirmation maison (plus de window.confirm). / EN: parcours go through the in-app confirmation.   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) : comme dans App.tsx — DashboardPage consomme lui-même useBlocRepliable, le provider doit l'englober.
import PageForge from "../../src/components/PageForge";
import ExplorateurCompact from "../../src/components/ExplorateurCompact";   // ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-6) : remplace SelecteurInventaire pour le parcours equiper — l'explorateur passe db + membership à la fenêtre Détails (bouton « Appliquer en jeu » a besoin des deux).
import { InventairePartageProvider } from "../../src/lib/inventairePartage";   // ⚠️ AJOUT (01/01/2027, nettoyage, N4b-6) : le VRAI fournisseur partagé (faux compte via installerFauxBungie).
import { installerFauxBungie } from "./faux/bungie";
import { mettreAJourSimulations, useSimulations } from "../../src/lib/forge/storeSimulations";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers } from "../logique/fixtures/fauxManifest";
import { demoBuild } from "../../src/data/demoBuild";   // ⚠️ AJOUT (17/12/2026, lot B, B12b) : brouillon semé pour `perks` (même construction que entree-panneau-resultat). / EN: draft seeded for perks.
import { CLE_BROUILLON_MON_BUILD } from "../../src/lib/brouillonMonBuild";   // ⚠️ AJOUT (17/12/2026, lot B, B12b). / EN: added.
import type { Simulations } from "../../src/lib/forge/simulation";

const params = new URLSearchParams(location.search);
const parcours = params.get("parcours") ?? "connexion";
const w = window as unknown as { __pret: boolean; __bungie: { sessionExpiree: boolean }; __piecesForge?: unknown[]; __simulerPerk?: () => void; __sims?: Simulations };
installerFauxBungie();
if (params.has("deconnecte")) w.__bungie.sessionExpiree = true;

const base = { stats: {}, isExotic: false, rarete: "Légendaire", icone: "" };
w.__piecesForge = [
  { ...base, itemHash: 5010, itemInstanceId: "w1", nom: "Fusil à paliers", slot: "energie", typeArme: "Fusil à impulsion", origine: "titan", equipe: true, perkHashes: [6901, 6912, 6921, 6931], perksParColonne: [{ socketIndex: 1, hash: 6901 }, { socketIndex: 2, hash: 6912 }, { socketIndex: 3, hash: 6921 }, { socketIndex: 4, hash: 6931 }] },
  { ...base, itemHash: 5001, itemInstanceId: "w2", nom: "Fusil d'essai", slot: "cinetique", typeArme: "Fusil automatique", origine: "coffre", perkHashes: [7201, 7212] },
];
w.__simulerPerk = () => mettreAJourSimulations((s) => ({ ...s, armes: { ...s.armes, w1: { ...(s.armes["w1"] ?? {}), 1: { choisi: 6903, effectif: 6904 } } } }));

function SondeSims() {
  w.__sims = useSimulations();
  return null;
}

if (parcours === "equiper") {
  const defs = manifestArmesDeTest();
  ajouterArmeRevisionAPaliers(defs);
  const { db } = creerFausseDb(defs);
  const membership = { membershipId: "1", membershipType: 3, displayName: "Test#1234" };
  // ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-6) : même construction que la page par défaut d'entree-inventaire.tsx (N4b-4b) — le VRAI InventairePartageProvider lit l'inventaire sur la fausse API (w1 « Fusil à paliers » au Titan), et ExplorateurCompact passe db + membership à la fenêtre Détails.
  createRoot(document.getElementById("racine")!).render(
    <ConfirmationProvider><BlocsRepliablesProvider>
      <div className="app-shell">
        <InventairePartageProvider membership={membership} db={db as never}>
          <ExplorateurCompact db={db as never} membership={membership} />
        </InventairePartageProvider>
        <SondeSims />
      </div>
    </BlocsRepliablesProvider></ConfirmationProvider>
  );
} else if (parcours === "arme") {
  const defs = manifestArmesDeTest();
  ajouterArmeRevisionAPaliers(defs);
  const { db } = creerFausseDb(defs);
  const membership = { membershipId: "1", membershipType: 3, displayName: "Test#1234" };
  createRoot(document.getElementById("racine")!).render(
    <div className="app-shell">
      <PageForge db={db} membership={membership} />
      <SondeSims />
    </div>
  );
} else {
  // scénario manifest factice avec un VRAI faux db (sinon la recherche plante) : le faux `manifest/download` ne sert un db que si window.__manifest est défini
  const defsC = manifestArmesDeTest();
  ajouterArmeRevisionAPaliers(defsC);
  (w as unknown as { __manifest?: unknown }).__manifest = { etat: { fr: "a-jour", en: "a-jour" }, appels: [], simulations: [], db: creerFausseDb(defsC).db };   // ⚠️ CHANGÉ (12/12/2026, lot A, revue #76) : "a-jour" = chargement auto depuis le cache au démarrage
  // ⚠️ AJOUT (17/12/2026, lot B, B12b) : `?parcours=perks` — le brouillon « Mon Build » porte l'arme w1 (même construction que entree-panneau-resultat.tsx) : la simulation faite dans la Forge active ALORS la pastille du panneau Résultat (Mon Build). / EN: perks — the draft carries w1 so the Forge simulation activates the Result panel pill.
  if (parcours === "perks") {
    const b = structuredClone(demoBuild);
    b.armes[0] = { ...b.armes[0], itemHash: 5010, itemInstanceId: "w1", slot: "energie", perkHashes: [6901, 6912, 6921, 6931], perksParColonne: [{ socketIndex: 1, hash: 6901 }, { socketIndex: 2, hash: 6912 }, { socketIndex: 3, hash: 6921 }, { socketIndex: 4, hash: 6931 }] };   // ⚠️ CHANGÉ (17/12/2026, lot B, B12b) : `perksParColonne` ajoutée — sans elle, `appliquerSimulationPiece` rend la pièce telle quelle et la pastille ne s'active pas. / EN: perksParColonne added — without it the piece is returned unchanged and the pill never activates.
    localStorage.setItem(CLE_BROUILLON_MON_BUILD, JSON.stringify(b));
  }
  // ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : un seul ConfirmationProvider (le doublon venait d'une édition ; le provider interne suffisait). / EN: single ConfirmationProvider (the duplicate came from an edit; the inner one was enough).
  // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : MemoryRouter autour de DashboardPage (comme BrowserRouter/HashRouter dans main.tsx). / EN: MemoryRouter around DashboardPage (like BrowserRouter/HashRouter in main.tsx).
  createRoot(document.getElementById("racine")!).render(<MemoryRouter><ConfirmationProvider><BlocsRepliablesProvider><DashboardPage /><SondeSims /></BlocsRepliablesProvider></ConfirmationProvider></MemoryRouter>);   // ⚠️ CHANGÉ (17/12/2026, lot B, B12b) : `<SondeSims />` ajouté — la sonde `window.__sims` sert aussi à l'appli complète (parcours perks). / EN: SondeSims added — the __sims probe also serves the full app.
}
w.__pret = true;
