import "../../src/styles/charte.css";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : charte chargée (équerres + var(--fa-texte-2) dans les tests et captures). / EN: charter loaded.
// FR : ⚠️ AJOUT (29/10/2026) - page de test de l'ÉCRAN DE L'OPTIMISEUR (`OptimiseurArmures`, mode « Viser des valeurs » de la page optimiseur depuis ⚠️ CHANGÉ 28/12/2026, C2-9b1) : le Manifest d'essai du casque chatoyant, dix armures de Titan (cinq emplacements × deux variantes, les « A » portées), un torse et un objet de classe EXOTIQUES très avantageux, une pièce aux statistiques incomplètes, un casque de Chasseur ; `onAjouterAuBuild` range les pièces ajoutées dans `window.__ajoutes` ; `onEnregistrer` note les demandes dans `window.__enregistrements`. / EN: ⚠️ ADDED then CHANGED - test page of the optimizer screen (now the "Target values" mode of the merged optimizer page).
import { createRoot } from "react-dom/client";
import { useState } from "react";
import OptimiseurArmures from "../../src/components/OptimiseurArmures";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";   // ⚠️ AJOUT (28/12/2026, C2-9b1) : comme App.tsx. / EN: as in App.tsx.
import { creerCasqueChatoyant } from "../logique/fixtures/casqueChatoyant";
import type { GearPiece } from "../../src/types/build";
import type { SolutionFusionnee } from "../../src/lib/forge/optimiseurFusionne";
import type { ModeMasterwork } from "../../src/data/buildOptimizer";

const { db, c1 } = creerCasqueChatoyant();
const SLOTS = ["casque", "gants", "torse", "jambes", "marque"];
const piece = (id: string, slot: string, stats: Record<string, number> | null, extra: Record<string, unknown> = {}) => ({ ...c1, itemInstanceId: id, nom: `Pièce ${id}`, slot, classeRequise: "titan", origine: "coffre", stats: stats ?? { sante: 0, melee: 5 }, ...extra }) as unknown as GearPiece;
const pieces: GearPiece[] = [];
SLOTS.forEach((slot, i) => {
  pieces.push(piece(`${slot}A`, slot, { sante: 0, melee: 5, grenade: 5, super: 25, classe: 40, arme: 25 }, { equipe: true, origine: "titan" }));
  pieces.push(piece(`${slot}B`, slot, { sante: 10 + i, melee: 0, grenade: 20, super: 10, classe: 5, arme: 35 }));
});
const params = new URLSearchParams(location.search);
if (params.has("exotiques")) {
  // un torse exotique (+70 Armes) et un objet de classe exotique (+85 Armes : le PLUS avantageux des deux, pour que la doctrine prismatique change vraiment le résultat)
  pieces.push(piece("torseX", "torse", { sante: 0, melee: 5, grenade: 5, super: 25, classe: 5, arme: 95 }, { isExotic: true, nom: "Torse exotique d'essai" }));
  pieces.push(piece("marqueX", "marque", { sante: 0, melee: 5, grenade: 5, super: 25, classe: 5, arme: 110 }, { isExotic: true, nom: "Objet de classe exotique d'essai" }));
}
if (params.has("ecartee")) pieces.push(piece("casqueI", "casque", null, { nom: "Casque aux statistiques incomplètes" }));
if (params.has("chasseur")) pieces.push(piece("casqueH", "casque", { sante: 0, melee: 5, grenade: 5, super: 25, classe: 40, arme: 25 }, { classeRequise: "chasseur", nom: "Casque de Chasseur" }));
// FR : ⚠️ AJOUT (28/12/2026, relecture PR #160, C2-9b1) - `?queExotiques` : seules les CINQ pièces « A » existent, TOUTES exotiques : avec exotique « Aucune », aucun candidat ne reste → aucune solution (data-aucune-solution). / EN: ⚠️ ADDED - `?queExotiques`: only the five "A" pieces, all exotic: with exotic "None", no candidate remains → no solution.
if (params.has("queExotiques")) for (const p of pieces) p.isExotic = true;
const w = window as unknown as { __ajoutes: GearPiece[]; __enregistrements: { solution: string[]; masterwork: ModeMasterwork }[] };
w.__ajoutes = [];
w.__enregistrements = [];
function Hote() {
  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - le champ « Nom du build simulé » est piloté par la page hôte (comme PageOptimiseur). / EN: the save-name field is owned by the host page (like PageOptimiseur).
  const [nom, setNom] = useState("");
  return (
    <div style={{ width: 1100, padding: 16, background: "#0d0f14", color: "#e8e6df", fontFamily: "system-ui, sans-serif" }}>
      <OptimiseurArmures db={db} pieces={pieces} prismatiqueDuBuild={params.has("prismatiqueBuild")} classeDuBuild="titan"
        exotiqueDuBuild={params.has("exotiqueBuild") ? "torseX" : null}
        onAjouterAuBuild={(p) => { w.__ajoutes.push(p); }}
        onEnregistrer={(solution: SolutionFusionnee, masterwork: ModeMasterwork) => { w.__enregistrements.push({ solution: solution.pieces.map(({ piece }) => piece.itemInstanceId ?? "?"), masterwork }); }}
        nomSaisie={nom} onChangerNom={setNom}
      />
    </div>
  );
}
createRoot(document.getElementById("racine")!).render(<ConfirmationProvider><Hote /></ConfirmationProvider>);
(window as unknown as { __pret: boolean }).__pret = true;
