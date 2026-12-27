// FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2, spec §2.7) - tests des fonctions PURES du bloc compact « Trouver un objet » (`src/lib/forge/explorateurCompact.ts`) : objet construit depuis une définition de Collection (décision 4), règle du « Où » au départ (décision 2), libellé du lien vers la Forge (0/1/N). / EN: ⚠️ ADDED - tests of the compact block's PURE functions.
import { pieceDepuisDefinition, ouAuDepart, libelleLienForge } from "../../src/lib/forge/explorateurCompact";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 900)); };

// --- décision 4 : l'objet de Collection = exactement l'ancien « + Ajouter au build » de la recherche du Manifest ---
const p = pieceDepuisDefinition({ hash: 5001, nom: "Fusil d'essai", icone: "https://www.bungie.net/icons/x.png", slot: "energie", isExotic: true });
ok("pieceDepuisDefinition : itemHash/nom/icone/slot/isExotic repris tels quels", p.itemHash === 5001 && p.nom === "Fusil d'essai" && p.icone === "https://www.bungie.net/icons/x.png" && p.slot === "energie" && p.isExotic === true, p);
ok("pieceDepuisDefinition : stats à {} et perkHashes à [] (objet non possédé)", JSON.stringify(p.stats) === "{}" && Array.isArray(p.perkHashes) && p.perkHashes.length === 0, p);
ok("pieceDepuisDefinition : AUCUN itemInstanceId (pas de « Transférer vers » en Collection, C2-6a) ni origine/équipe", p.itemInstanceId === undefined && p.origine === undefined && p.equipe === undefined, p);
ok("pieceDepuisDefinition : isExotic facultatif, défaut false", pieceDepuisDefinition({ hash: 5002, nom: "Lance-roquettes d'essai", slot: "lourde" }).isExotic === false);
ok("pieceDepuisDefinition : une armure (slot armure) passe aussi", pieceDepuisDefinition({ hash: 5301, nom: "Casque d'essai", slot: "casque" }).slot === "casque");

// --- décision 2 : Où au départ = Inventaire si l'inventaire est chargé, sinon Collection ---
ok("ouAuDepart : inventaire chargé → « inventaire »", ouAuDepart(true) === "inventaire");
ok("ouAuDepart : inventaire non chargé → « collection »", ouAuDepart(false) === "collection");

// --- libellé du lien vers la Forge ---
ok("libelleLienForge : 1 → « Voir le résultat dans la Forge → » (singulier)", libelleLienForge(1) === "Voir le résultat dans la Forge →", libelleLienForge(1));
ok("libelleLienForge : 6 → « Voir les 6 résultats dans la Forge → » (pluriel)", libelleLienForge(6) === "Voir les 6 résultats dans la Forge →", libelleLienForge(6));
ok("libelleLienForge : 2 → pluriel « Voir les 2 résultats dans la Forge → »", libelleLienForge(2) === "Voir les 2 résultats dans la Forge →", libelleLienForge(2));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
