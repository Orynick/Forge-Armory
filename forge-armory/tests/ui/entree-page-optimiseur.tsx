import "../../src/styles/charte.css";   // charte embarquée (build.mjs l'inline alors dans le HTML). / EN: charter inlined by build.mjs.
// FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) - page de test de `PageOptimiseur` (l'optimiseur FUSIONNÉ) : un faux inventaire PARTAGÉ (comme les autres entrées avec fournisseur), un build de Titan (doctrine complète avec `?doctrineComplete`, exotique d'essai dans Mon Build avec `?exotiqueBuild`, doctrine prismatique avec `?prismatique`), le Manifest d'essai du casque chatoyant. Variantes : `?exotiques` ajoute un torse et un objet de classe exotiques aux pièces chargées. Un espion `fetch` journalise les requêtes (`window.__reseau`) : aucune écriture vers Bungie ne doit passer. / EN: ⚠️ ADDED - test page of the merged optimizer page: shared fake inventory, a Titan build, variants via URL.
import { createRoot } from "react-dom/client";
import PageOptimiseur from "../../src/components/PageOptimiseur";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";   // la page consomme useConfirmation. / EN: the page uses useConfirmation.
import { InventairePartageContext, type InventairePartage } from "../../src/lib/inventairePartage";
import { creerCasqueChatoyant } from "../logique/fixtures/casqueChatoyant";
import { demoBuild } from "../../src/data/demoBuild";
import type { BuildDraft, GearPiece } from "../../src/types/build";

const { db, c1 } = creerCasqueChatoyant();
const params = new URLSearchParams(location.search);
const SLOTS = ["casque", "gants", "torse", "jambes", "marque"];
const piece = (id: string, slot: string, stats: Record<string, number> | null, extra: Record<string, unknown> = {}) => ({ ...c1, itemInstanceId: id, nom: `Pièce ${id}`, slot, classeRequise: "titan", origine: "coffre", stats: stats ?? { sante: 0, melee: 5 }, ...extra }) as unknown as GearPiece;
const pieces: GearPiece[] = [];
SLOTS.forEach((slot, i) => {
  pieces.push(piece(`${slot}A`, slot, { sante: 0, melee: 5, grenade: 5, super: 25, classe: 40, arme: 25 }, { equipe: true, origine: "titan" }));
  pieces.push(piece(`${slot}B`, slot, { sante: 10 + i, melee: 0, grenade: 20, super: 10, classe: 5, arme: 35 }));
});
if (params.has("exotiques")) {
  pieces.push(piece("torseX", "torse", { sante: 0, melee: 5, grenade: 5, super: 25, classe: 5, arme: 95 }, { isExotic: true, nom: "Torse exotique d'essai" }));
  pieces.push(piece("marqueX", "marque", { sante: 0, melee: 5, grenade: 5, super: 25, classe: 5, arme: 110 }, { isExotic: true, nom: "Objet de classe exotique d'essai" }));
}
const build: BuildDraft = {
  ...structuredClone(demoBuild),
  subclass: {
    ...demoBuild.subclass,
    classe: "titan",
    element: params.has("prismatique") ? "prismatique" : "stase",
    ...(params.has("doctrineComplete") ? { superHash: 1, meleeHash: 2, grenadeHash: 3, classeHash: 4, sautHash: 5 } : {}),
  },
  armure: params.has("exotiqueBuild") ? [pieces.find((p) => p.itemInstanceId === "torseX") as GearPiece] : [],
};
const w = window as unknown as { __pret: boolean; __reseau: { url: string; methode: string }[]; __ajoutes: GearPiece[]; __retour: number };
w.__reseau = [];
w.__ajoutes = [];
w.__retour = 0;
const fetchReel = typeof window.fetch === "function" ? window.fetch.bind(window) : null;
window.fetch = (async (url: unknown, init?: { method?: string }) => {
  w.__reseau.push({ url: String(url), methode: init?.method ?? "GET" });
  if (fetchReel) return fetchReel(url, init);
  throw new Error("réseau indisponible dans les tests d'interface");
}) as typeof window.fetch;
const partage: InventairePartage = { etat: "pret", objets: pieces, chargeA: new Date(0), erreur: null, charger: async () => {}, marquerPerime: () => {} };
createRoot(document.getElementById("racine")!).render(
  <ConfirmationProvider>
    <InventairePartageContext.Provider value={partage}>
      <div className="app-shell" style={{ maxWidth: 1100, padding: 16 }}>
        <PageOptimiseur
          build={build}
          membership={{ membershipId: "1", membershipType: 3, displayName: "Test#1234" }}
          db={db}
          auteur="Test#1234"
          onRetour={() => { w.__retour++; }}
          prismatiqueDuBuild={params.has("prismatique")}
          onAjouterAuBuild={(p) => { w.__ajoutes.push(p); }}
        />
      </div>
    </InventairePartageContext.Provider>
  </ConfirmationProvider>
);
w.__pret = true;
