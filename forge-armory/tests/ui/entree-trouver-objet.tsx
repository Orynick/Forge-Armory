// FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2) - page de test du bloc compact « Trouver un objet » du Build Analyzer : la VRAIE appli (DashboardPage dans MemoryRouter, comme entree-repli) avec les faux modules Bungie, un faux Manifest et le faux inventaire.
//   Variantes par l'adresse :
//   - `?reference` : les SIX ARMES de référence (5101–5106, perks 6501/6502/6503) ;
//   - `?armures` : le catalogue d'armures d'essai ;
//   - `?anglais` : fausse base EN (perks 6501/6502/6503 → Rampage/Master of Arms/Devour) ;
//   - `?inventaire` : exemplaires possédés de référence dans le modèle Bungie (w9 = 5101 perk 6501 au Coffre, w10 = 5103 perk 6503 chez le Titan, équipée) ;
//   - `?inventaireEnRetard` : lecture du profil ralentie (3 s) : le bloc démarre sur Collection puis passe sur Inventaire quand l'inventaire arrive ;
//   - `?catalogueLent` : construction du catalogue ralentie (3 s) — le bloc affiche son état de chargement au premier mot tapé (correction de relecture PR #156) ;
//   - `?sansCompte` : aucun compte Destiny lié renvoyé (non connecté, `membership` null) — le bloc affiche « Connectez-vous à Bungie… » sur Où = Inventaire.
//   `window.__pret` : page montée ; `window.__reseau` : journal des appels fetch (les collections du compte passent par `components=800`). / EN: test page of the compact "Find an item" block.
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../src/styles/charte.css";
import DashboardPage from "../../src/pages/DashboardPage";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { installerFauxBungie } from "./faux/bungie";
import { creerFausseDb, manifestArmesDeTest, ajouterArmesReference, ajouterCatalogueArmures, ajouterArmeRevisionAPaliers, T_OBJET } from "../logique/fixtures/fauxManifest";
import { demoBuild } from "../../src/data/demoBuild";
import { CLE_BROUILLON_MON_BUILD } from "../../src/lib/brouillonMonBuild";

const w = window as unknown as {
  __pret: boolean; __manifest?: unknown; __reseau: { url: string; methode: string }[];
  __bungie?: { delai: number; modele: Record<string, { hash: number; endroit: string; equipe: boolean }> };
  __socketsSupplementaires?: Record<string, unknown>;
};
const params = new URLSearchParams(location.search);
installerFauxBungie();

// FR : journal des appels réseau PAR-DESSUS le faux Bungie (pour compter les lectures de collections au repos du bloc) + collectibles factices pour `components=800` (9201/9202 obtenus, 9203/9204/9205 non). / EN: network journal on top of the fake Bungie + fake collectibles for `components=800`.
w.__reseau = [];
const fetchFaux = (window as unknown as { fetch: (u: string, i?: { method?: string }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown>; text: () => Promise<string> }> }).fetch;
(window as unknown as { fetch: unknown }).fetch = async (url: string, init?: { method?: string }) => {
  w.__reseau.push({ url: String(url), methode: init?.method ?? "GET" });
  const r = await fetchFaux(url, init);
  if (String(url).includes("components=800")) {
    const corps = await r.json() as { ErrorCode: number; Response: Record<string, unknown> };
    corps.Response.profileCollectibles = { data: { collectibles: { "9201": { state: 0 }, "9202": { state: 0 }, "9203": { state: 1 }, "9204": { state: 1 }, "9205": { state: 1 } } } };
    corps.Response.characterCollectibles = { data: {} };
    return { ok: r.ok, status: r.status, json: async () => corps, text: async () => JSON.stringify(corps) };
  }
  return r;
};

// FR : `?sansCompte` : non connecté — l'appel des comptes liés renvoie AUCUN compte Destiny (`membership` null dans toute la page). / EN: `?sansCompte`: signed out — the linked-accounts call returns NO Destiny account (membership null page-wide).
if (params.has("sansCompte")) {
  const fetchAvecReseau = (window as unknown as { fetch: unknown }).fetch as (u: string, i?: { method?: string }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown>; text: () => Promise<string> }>;
  (window as unknown as { fetch: unknown }).fetch = async (url: string, init?: { method?: string }) => {
    if (String(url).includes("/User/GetMembershipsForCurrentUser/")) {
      const corps = { ErrorCode: 1, Response: { destinyMemberships: [], primaryMembershipId: null, bungieNetUser: { cachedBungieGlobalDisplayName: "Test", cachedBungieGlobalDisplayNameCode: 1234 } } };
      return { ok: true, status: 200, json: async () => corps, text: async () => JSON.stringify(corps) };
    }
    return fetchAvecReseau(url, init);
  };
}

const defs = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defs);   // ⚠️ arme 5010 « Fusil à paliers » : présente dans le brouillon semé ci-dessous. / EN: weapon 5010, present in the seeded draft.
if (params.has("reference")) ajouterArmesReference(defs);
// FR : ⚠️ AJOUT (29/12/2026, ergonomie lot C2, C2-14) - l'arme 5103 reçoit des `investmentStats` de base + un groupe de stats, pour que « Statistiques du modèle » (calculerStatsArme sans plugs) produise des lignes dans les tests. / EN: weapon 5103 gets base investmentStats + a stat group, so "model stats" produce lines in tests.
if (params.has("reference")) {
  const objets = defs[T_OBJET] as Record<number, Record<string, unknown>>;
  defs["DestinyStatDefinition"] = { ...(defs["DestinyStatDefinition"] as Record<number, unknown> ?? {}), 9001: { displayProperties: { name: "Impact" } }, 9002: { displayProperties: { name: "Portée" } }, 9003: { displayProperties: { name: "Cadence de tir" } } };
  defs["DestinyStatGroupDefinition"] = { ...(defs["DestinyStatGroupDefinition"] as Record<number, unknown> ?? {}), 9100: { maximumValue: 100, scaledStats: [ { statHash: 9001, maximumValue: 100 }, { statHash: 9002, maximumValue: 100 }, { statHash: 9003, displayAsNumeric: true, maximumValue: 100 } ] } };
  objets[5103].investmentStats = [ { statTypeHash: 9001, value: 55 }, { statTypeHash: 9002, value: 40 }, { statTypeHash: 9003, value: 30 } ];
  objets[5103].stats = { statGroupHash: 9100 };
}
if (params.has("armures")) ajouterCatalogueArmures(defs);
const { db } = creerFausseDb(defs);

// FR : `?anglais` : fausse base ANGLAISE (mêmes hashs ; avec `?reference`, les noms des perks 6501/6502/6503 sont traduits). / EN: `?anglais`: fake ENGLISH base (same hashes; reference perk names translated).
let dbEn: unknown = null;
if (params.has("anglais")) {
  const defsEn = structuredClone(defs);
  const objets = defsEn[T_OBJET] as Record<number, { displayProperties?: { name?: string } }>;
  if (params.has("reference")) for (const [h, nom] of [[6501, "Rampage"], [6502, "Master of Arms"], [6503, "Devour"]] as Array<[number, string]>) {
    if (objets[h]) objets[h].displayProperties = { ...objets[h].displayProperties, name: nom };
  }
  dbEn = creerFausseDb(defsEn).db;
}
// FR : `?catalogueLent` : le double de `catalogueArmes`/`catalogueArmures` retarde la construction du catalogue de 3 s. / EN: `?catalogueLent`: the catalog modules' test double delays the catalog build by 3 s.
w.__manifest = { etat: { fr: "a-jour", en: "a-jour" }, appels: [], simulations: [], db, ...(dbEn ? { dbEn } : {}), ...(params.has("catalogueLent") ? { catalogueLent: 3000 } : {}) };

// FR : `?inventaire` : exemplaires possédés de référence ajoutés au MODÈLE Bungie (lus par le VRAI listerObjetsPossedes du fournisseur partagé) : w9 = 5101 (perk 6501) au Coffre, w10 = 5103 (perk 6503) chez le Titan, équipée. / EN: `?inventaire`: reference instances added to the Bungie model (read by the shared provider's real listerObjetsPossedes).
if (params.has("inventaire") && params.has("reference")) {
  const bungie = w.__bungie!;
  bungie.modele.w9 = { hash: 5101, endroit: "coffre", equipe: false };
  bungie.modele.w10 = { hash: 5103, endroit: "titan", equipe: true };
  w.__socketsSupplementaires = {
    w9: { sockets: [{ plugHash: 0, isEnabled: false }, { plugHash: 6501, isEnabled: true }] },
    w10: { sockets: [{ plugHash: 0, isEnabled: false }, { plugHash: 6503, isEnabled: true }] },
  };
}
// FR : `?inventaireEnRetard` : lecture du profil ralentie de 3 s (inventaire « en retard »). / EN: `?inventaireEnRetard`: 3 s-delayed profile read ("late" inventory).
if (params.has("inventaireEnRetard")) w.__bungie!.delai = 3000;

localStorage.setItem(CLE_BROUILLON_MON_BUILD, JSON.stringify(demoBuild));

const vueInitiale = params.get("vue") === "forge" ? "/forge" : "/";
createRoot(document.getElementById("racine")!).render(
  <MemoryRouter initialEntries={[vueInitiale]}>
    <ConfirmationProvider>
      <BlocsRepliablesProvider>
        <div className="app-shell">
          <DashboardPage />
        </div>
      </BlocsRepliablesProvider>
    </ConfirmationProvider>
  </MemoryRouter>
);
w.__pret = true;
