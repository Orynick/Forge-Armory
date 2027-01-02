// FR : ⚠️ AJOUT (19/12/2026, ergonomie lot C1, sous-lot C1-2) - page de test des VRAIS composants `ResumeBuild` (Mon Build), `SelecteurInventaire` (Mon Inventaire) et `Souhaits` sur faux Manifest (`ajouterArmeRevisionAPaliers` : perks 6901-6933 AVEC descriptions + colonne d'ORIGINE 6951/6952) et faux inventaire (`window.__piecesForge`). But : tester l'infobulle de perk aux endroits 3 à 7 de la spec C1 §2.2 (script `infobulle-build-analyzer.py`). La pièce d'essai « Fusil à paliers » (5010) porte les perks 6901/6911/6921/6931 + la particularité d'origine 6951 ; le souhait vise 6901 en colonne 1, que l'exemplaire possédé porte (mention « ✔ obtenue »). `window.__texteSurvolAttendu` expose le `texteSurvol` actuel de la pièce pour comparer le contenu de la bulle « résumé de pièce » (option B décidée par Ory le 19/12/2026).
// FR : ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-5) - la section « Mon Inventaire » monte le vrai « Trouver un objet » (`ExplorateurCompact`) à la place de `SelecteurInventaire` (plus affiché depuis C2) ; `texteSurvol` vient de `resumePiece.tsx` (N4a). La page teste désormais les vrais `ResumeBuild`, `ExplorateurCompact` et `Souhaits`. / EN: the inventory section now mounts the real "Find an item".
import { createRoot } from "react-dom/client";
import ResumeBuild from "../../src/components/ResumeBuild";
import { texteSurvol } from "../../src/components/resumePiece";   // ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-5) : texteSurvol déplacé de SelecteurInventaire vers resumePiece (N4a)
import ExplorateurCompact from "../../src/components/ExplorateurCompact";   // ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-5)
import Souhaits from "../../src/components/Souhaits";
import InfobulleGlobale from "../../src/components/InfobulleGlobale";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { InventairePartageContext, type InventairePartage } from "../../src/lib/inventairePartage";   // ⚠️ AJOUT (01/01/2027, nettoyage, N4b-5) : fournisseur statique « pret » pour l'explorateur (mêmes pièces que window.__piecesForge)
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { demoBuild } from "../../src/data/demoBuild";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers } from "../logique/fixtures/fauxManifest";
import type { GearPiece } from "../../src/types/build";

const { db } = creerFausseDb(ajouterArmeRevisionAPaliers(manifestArmesDeTest()));
const membership = { membershipId: "1", membershipType: 3, displayName: "Test#1234" };
const personnages = [{ characterId: "p1", classe: "Titan", lumiere: 2000 }];

// FR : la pièce d'essai commune aux trois vues : arme 5010 « Fusil à paliers », perks de colonnes 6901/6911/6921/6931 + particularité d'origine 6951, possédée au Coffre. / EN: the test piece shared by the three views.
const base = { stats: {}, isExotic: false, rarete: "Légendaire", icone: "https://www.bungie.net/icons/x.png" };
const piece = {
  ...base, itemHash: 5010, itemInstanceId: "i1", nom: "Fusil à paliers", slot: "energie", typeArme: "Fusil à impulsion", origine: "coffre", equipe: false,
  perkHashes: [6901, 6911, 6921, 6931, 6951],
  perksParColonne: [{ socketIndex: 1, hash: 6901 }, { socketIndex: 2, hash: 6911 }, { socketIndex: 3, hash: 6921 }, { socketIndex: 4, hash: 6931 }, { socketIndex: 6, hash: 6951 }],
} as unknown as GearPiece;
// FR : un casque avec UN mod (6931 « Crosse de contrepoids », type « Mod d'arme ») pour couvrir les icônes de mods d'armure de l'endroit 4. / EN: a helmet with ONE mod to cover the armor-mod icons of place 4.
const casque = { ...base, itemHash: 5005, itemInstanceId: "c1", nom: "Casque d'essai", slot: "casque", classeRequise: "titan", origine: "titan", perkHashes: [6931] } as unknown as GearPiece;

// FR : inventaire factice (module `tests/ui/faux/inventaire.ts` substitut) : la même pièce, possédée. / EN: fake inventory: the same piece, owned.
(window as unknown as { __piecesForge: unknown[] }).__piecesForge = [piece];
// FR : le texte de survol ACTUEL de la pièce, pour comparer la bulle « résumé de pièce » (même texte qu'avant, option B). / EN: the piece's CURRENT hover text, to compare the "piece summary" bubble (same text as before, option B).
(window as unknown as { __texteSurvolAttendu: string }).__texteSurvolAttendu = texteSurvol(piece, db as never);
// FR : un souhait semé en localStorage (clé `forge-armory.souhaits.v1`) : le « Fusil à paliers » avec le canon 6901 visé en colonne 1 — que l'exemplaire possédé porte (mention « ✔ obtenue sur un de vos exemplaires »). / EN: a wish seeded in localStorage: the wished perk 6901 in column 1, which the owned instance carries.
localStorage.setItem("forge-armory.souhaits.v1", JSON.stringify({
  version: 1,
  souhaits: [{ id: "s1", hashArme: 5010, nomArme: "Fusil à paliers", categorie: "energie", perksVisées: { 1: 6901 }, ajouteLe: "2026-12-19T00:00:00.000Z" }],
}));

const build = { ...structuredClone(demoBuild), armes: [piece], armure: [casque] };
(window as unknown as { __ajouts: string[] }).__ajouts = [];

createRoot(document.getElementById("racine")!).render(
  <ConfirmationProvider><BlocsRepliablesProvider>
    <div className="app-shell">
      <section data-test-monbuild="">
        <h2>Mon Build (test C1-2)</h2>
        <ResumeBuild build={build as never} membership={membership} personnages={personnages as never} db={db as never} />
      </section>
      <section data-test-inventaire="">
        <h2>Trouver un objet (test C1-2)</h2>
        {/* ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-5) : le vrai « Trouver un objet » remplace SelecteurInventaire. Solution choisie : fournisseur statique « pret » (InventairePartageContext.Provider) avec les MÊMES pièces que `window.__piecesForge` — plus simple que le vrai provider sur la fausse API, et données identiques. */}
        <InventairePartageContext.Provider value={{ etat: "pret", objets: [piece], chargeA: new Date(0), erreur: null, charger: async () => {}, marquerPerime: () => {} } as InventairePartage}>
          <ExplorateurCompact db={db as never} membership={membership} onAjouterObjet={(p: GearPiece) => (window as unknown as { __ajouts: string[] }).__ajouts.push(p.itemInstanceId ?? "?")} />
        </InventairePartageContext.Provider>
      </section>
      <section data-test-souhaits="">
        <h2>Souhaits (test C1-2)</h2>
        <Souhaits membership={membership} db={db as never} />
      </section>
    </div>
    <InfobulleGlobale />
  </BlocsRepliablesProvider></ConfirmationProvider>
);
(window as unknown as { __pret: boolean }).__pret = true;
