// FR : ⚠️f AJOUT (02/12/2026, chantier draft-filtre-ensemble, TODO §32) - TESTS du filtre « Ensemble d'armure » (`src/lib/manifest/ensembles.ts`) : liste des ensembles DISTINCTS des armures réellement présentes (armes ignorées, sans ensemble ignorées, triée), et le filtre EXACT (armure seule, nom d'ensemble exact — pas de recherche texte). Le résolveur est INJECTÉ : testable sans Manifest.
// EN: tests of the armor-set filter: distinct set list and exact-match filtering, with an injected resolver.
import { ensemblesDistincts, passeFiltreEnsemble, SLOTS_ARMURE } from "../../src/lib/manifest/ensembles";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

// FR : résolveur factice : hash pair → « Ensemble A », hash impair → pas d'ensemble ; casse volontaire pour le tri. / EN: fake resolver.
const resoudre = (hash: number) => (hash % 2 === 0 ? (hash % 4 === 0 ? "Ensemble Khvostov" : "ensemble azimut") : undefined);

const pieces = [
  { slot: "casque", itemHash: 4 },      // Ensemble Khvostov
  { slot: "torse", itemHash: 2 },       // ensemble azimut
  { slot: "jambes", itemHash: 2 },      // ensemble azimut (doublon de nom → UNE seule entrée)
  { slot: "marque", itemHash: 3 },      // pas d'ensemble
  { slot: "lourde", itemHash: 4 },      // ARME : ignorée même si son hash résout
  { slot: undefined, itemHash: 4 },     // sans slot : ignorée
];

// ---------- 1. ensembles distincts (options du menu) ----------
const liste = ensemblesDistincts(pieces as { slot?: string; itemHash: number }[], resoudre);
ok("ensembles DISTINCTS des armures présentes, armes ignorées", liste.length === 2 && liste.includes("Ensemble Khvostov") && liste.includes("ensemble azimut"));
ok("trié en français (localeCompare)", liste[0] === "ensemble azimut" && liste[1] === "Ensemble Khvostov");
ok("sans doublon (deux pièces du même ensemble = UNE option)", liste.filter((n) => n === "ensemble azimut").length === 1);
ok("liste vide : aucune armure → aucune option (le menu est masqué)", ensemblesDistincts([], resoudre).length === 0);
ok("toutes sans ensemble → aucune option (menu masqué : rien à filtrer)", ensemblesDistincts([{ slot: "casque", itemHash: 3 }], resoudre).length === 0);
ok("résolveur qui ne renvoie rien (pas de Manifest) → aucune option", ensemblesDistincts(pieces as { slot?: string; itemHash: number }[], () => undefined).length === 0);

// ---------- 2. le filtre EXACT ----------
const azimut = "ensemble azimut";
ok("passe : armure de l'ensemble choisi", passeFiltreEnsemble({ slot: "torse", itemHash: 2 }, azimut, resoudre) === true);
ok("ne passe PAS : armure d'un autre ensemble (correspondance EXACTE, pas de texte partiel)", passeFiltreEnsemble({ slot: "casque", itemHash: 4 }, azimut, resoudre) === false);
ok("ne passe PAS : armure sans ensemble", passeFiltreEnsemble({ slot: "marque", itemHash: 3 }, azimut, resoudre) === false);
ok("ne passe PAS : ARME (même si le hash résout) — le filtre est ARMURES uniquement", passeFiltreEnsemble({ slot: "lourde", itemHash: 4 }, "Ensemble Khvostov", resoudre) === false);
ok("SLOTS_ARMURE : les cinq emplacements d'armure, rien d'autre", SLOTS_ARMURE.join(",") === "casque,gants,torse,jambes,marque");

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
