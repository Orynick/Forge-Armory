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
import { BlocRepliable, BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - `?sans-aide=1` ajoute un bloc témoin SANS aide pour conserver le contrôle DOM 13.8 après le câblage de doctrine.
// EN: `?sans-aide=1` adds a block WITHOUT help so DOM control 13.8 keeps its original strength after doctrine is wired.
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { installerFauxBungie } from "./faux/bungie";
import { mettreAJourSimulations } from "../../src/lib/forge/storeSimulations";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers, ajouterArmureForge } from "../logique/fixtures/fauxManifest";   // ⚠️ AJOUT (16/12/2026, lot B, B8.4, revue #98) : ajouterArmureForge ajoute le casque 5301 (prises de mods) au faux manifest. / EN: adds helmet 5301 (mod sockets) to the fake manifest.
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
  __simulerMod?: () => void;
  __effacerSimulations?: () => void;
};
const params = new URLSearchParams(location.search);
installerFauxBungie();

const defs = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defs);
ajouterArmureForge(defs);   // ⚠️ AJOUT (16/12/2026, lot B, B8.4, revue #98) : casque 5301 + ses mods dans le faux db. / EN: helmet 5301 + its mods in the fake db.
// ⚠️ AJOUT (16/12/2026, lot B, B8.4, revue #98) : mêmes rustines que lien-score-simule.test.ts —
// mod 7414 « Mod de grenade solaire » (verbe « Blessure solaire », +10 grenade, coût 5) et coûts
// d'énergie, pour qu'une simulation de mod change VRAIMENT le score (écart simulé non nul).
// EN: same patches as lien-score-simule.test.ts — mod 7414 (solar verb, +10 grenade, cost 5) and
// energy costs, so an armor-mod simulation really moves the score (non-zero delta).
{
  const objets = defs["DestinyInventoryItemDefinition"] as Record<number, Record<string, unknown>>;
  const jeux = defs["DestinyPlugSetDefinition"] as Record<number, unknown>;
  const pl = (nom: string, categorie: string, inv: Array<[number, number]>, description: string, cout: number) => ({
    displayProperties: { name: nom, icon: `/icons/${nom.replace(/\W+/g, "-")}.png`, description },
    plug: { plugCategoryIdentifier: categorie, energyCost: { energyCost: cout, energyTypeHash: 1 } },
    investmentStats: inv.map(([statTypeHash, value]) => ({ statTypeHash, value })),
  });
  objets[7414] = pl("Mod de grenade solaire", "enhancements.v2_general", [[8803, 10]], "Les grenades infligent Blessure solaire aux cibles.", 5);
  objets[7415] = pl("Mod de santé fragile", "enhancements.v2_general", [[8801, -10]], "Réduit la santé.", 1);
  for (const [h, c] of [[7411, 3], [7412, 1]] as Array<[number, number]>) objets[h].plug = { ...(objets[h].plug as object ?? {}), energyCost: { energyCost: c, energyTypeHash: 1 } };
  jeux[8301] = { reusablePlugItems: [7411, 7412, 7413, 7414, 7415].map((h) => ({ plugItemHash: h })) };
}
const { db } = creerFausseDb(defs);
w.__manifest = { etat: { fr: "a-jour", en: "a-jour" }, appels: [], simulations: [], db };

// ⚠️ AJOUT (16/12/2026, lot B, B8.4) : le build de départ porte une arme « w1 » (brouillon B6),
// pour que __simulerPerk active VRAIMENT la pastille de simulation (les perks simulés sont
// indexés par itemInstanceId). / EN: the starting build carries a "w1" weapon (B6 draft), so
// __simulerPerk really activates the simulation pill (simulated perks are keyed by instance id).
const buildW1 = structuredClone(demoBuild);
// ⚠️ CHANGÉ (16/12/2026, lot B, B8.4, revue #98) : arme RÉELLE du faux manifest (5010 « Fusil à
// paliers »), sinon le score simulé == score réel (delta 0) et l'écart « +n simulé » n'apparaît
// jamais. / EN: ⚠️ CHANGED - REAL weapon from the fake manifest (5010), otherwise the simulated
// score equals the real one (delta 0) and the "+n simulé" delta never shows.
buildW1.armes[0] = {
  ...buildW1.armes[0],
  itemHash: 5010,
  itemInstanceId: "w1",
  slot: "energie",
  perkHashes: [6901, 6912, 6921, 6931],
  perksParColonne: [
    { socketIndex: 1, hash: 6901 },
    { socketIndex: 2, hash: 6912 },
    { socketIndex: 3, hash: 6921 },
    { socketIndex: 4, hash: 6931 },
  ],
};
// ⚠️ CHANGÉ (16/12/2026, lot B, B8.4, revue #98) : sous-classe SOLAIRE + casque RÉEL du faux
// manifest (5301, mod de santé 7411 en prise 2, énergie 5/3) ; simuler le mod 7414 « grenade
// solaire » applique le verbe « Blessure solaire » → pilier 4 et score global changent (écart
// simulé non nul, visible en jaune). / EN: ⚠️ CHANGED - SOLAR subclass + REAL helmet from the fake
// manifest (5301, health mod 7411 in socket 2, energy 5/3); simulating mod 7414 "solar grenade"
// applies the "Blessure solaire" verb → pillar 4 and global score change (non-zero delta).
buildW1.subclass = { ...buildW1.subclass, element: "solaire" };
buildW1.armure[0] = {
  ...buildW1.armure[0],
  itemHash: 5301,
  itemInstanceId: "a1",
  slot: "casque",
  stats: { sante: 20, melee: 10, grenade: 15, super: 8, classe: 12, arme: 25 },
  energie: { capacite: 5, utilisee: 3 },
  perkHashes: [7401, 7402, 7411, 7421, 7431],
  perksParColonne: [
    { socketIndex: 0, hash: 7401 },
    { socketIndex: 1, hash: 7402 },
    { socketIndex: 2, hash: 7411 },
    { socketIndex: 3, hash: 7421 },
    { socketIndex: 4, hash: 7431 },
  ],
} as never;
// ⚠️ AJOUT (16/12/2026, lot B, B8.4, revue #98) : `?vide=1` = PAS de brouillon semé → build VIDE
// (demoBuild) pour le contrôle de disposition du panneau. / EN: `?vide=1` = no draft seeded → EMPTY
// build (demoBuild) for the panel layout check.
// FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - `?ajustement=1` : un ajustement de stats manuel (boutons −/+ du pilier 5) dans le faux build → le pilier 5 porte detailsMarques « simulé » (badge dans aDroite). / EN: `?ajustement=1`: a manual stat adjustment in the fake build → pillar 5 carries "simulé" detailsMarques.
if (params.has("ajustement")) buildW1.ajustementsStats = { grenade: 10 };
if (!params.has("vide")) localStorage.setItem(CLE_BROUILLON_MON_BUILD, JSON.stringify(buildW1));

w.__attendu = (contexte) => evaluerBuild({ ...buildW1, contexte }, [], db, poidsActifsEnFractions(lirePonderations())).scoreGlobal;

w.__simulerPerk = () => mettreAJourSimulations((s) => ({ ...s, armes: { ...s.armes, w1: { ...(s.armes["w1"] ?? {}), 1: { choisi: 6903, effectif: 6904 } } } }));
w.__simulerMod = () => mettreAJourSimulations((s) => ({ ...s, armures: { ...(s.armures ?? {}), a1: { 2: { choisi: 7414, effectif: 7414 } } } }));
// FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - `window.__effacerSimulations()` : remet le magasin de simulations à vide (pour le contrôle 13.3 du badge « simulé » du pilier 5, puis retour au réel avant 13.6). / EN: resets the simulations store to empty.
w.__effacerSimulations = () => mettreAJourSimulations((s) => ({ ...s, armes: {}, armures: {} }));

// FR : ⚠️ AJOUT (20/12/2026, lot C1, C1-4) - `?shell=1` reproduce le `.app-shell` de l'application réelle pour mesurer la poignée sans double dégagement. / EN: `?shell=1` reproduces the real app shell for handle measurements without double spacing.
createRoot(document.getElementById("racine")!).render(
  <MemoryRouter>
    <ConfirmationProvider>
      <BlocsRepliablesProvider>
        {params.has("sans-aide") && (
          <BlocRepliable id="connexion" ouvert={true} onBasculer={() => {}}>
            <span>Bloc témoin sans aide</span>
          </BlocRepliable>
        )}
        {params.has("shell") ? <div className="app-shell"><DashboardPage /></div> : <DashboardPage />}
      </BlocsRepliablesProvider>
    </ConfirmationProvider>
  </MemoryRouter>
);
w.__pret = true;
