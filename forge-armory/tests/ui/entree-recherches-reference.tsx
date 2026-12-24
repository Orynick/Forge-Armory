// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-0) - vrai PageForge avec le faux inventaire complété pour les recherches UI de référence. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-0) - real PageForge with the supplemented fake inventory for UI reference searches.
import "../../src/styles/charte.css";
import { createRoot } from "react-dom/client";
import PageForge from "../../src/components/PageForge";
import { ajouterArmesReference, ajouterCatalogueArmures, creerFausseDb, manifestArmesDeTest } from "../logique/fixtures/fauxManifest";
import { COMPLEMENTS_REFERENCE_C20, FACONNEES, PIECES } from "./faux/inventaire";

const defs = ajouterCatalogueArmures(ajouterArmesReference(manifestArmesDeTest()));
const { db } = creerFausseDb(defs);
(window as unknown as { __piecesForge: unknown[] }).__piecesForge = [...PIECES, ...FACONNEES, ...COMPLEMENTS_REFERENCE_C20];
(window as unknown as { fetch: unknown }).fetch = async () => ({
  ok: true,
  status: 200,
  json: async () => ({ ErrorCode: 1, Response: { profileCollectibles: { data: { collectibles: { "9001": { state: 0 }, "9002": { state: 1 }, "9101": { state: 0 }, "9102": { state: 1 }, "9103": { state: 0 }, "9104": { state: 0 }, "9201": { state: 0 }, "9202": { state: 0 }, "9203": { state: 1 }, "9204": { state: 1 }, "9205": { state: 0 } } } }, characterCollectibles: { data: {} } } }),
  text: async () => "{}",
});
const membership = { membershipId: "1", membershipType: 3, displayName: "Test#1234" } as const;
createRoot(document.getElementById("racine")!).render(<div className="app-shell"><PageForge db={db} membership={membership} /></div>);
(window as unknown as { __pret: boolean }).__pret = true;
