// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, LOT 2 de la spec « armes : statistiques, recherche par perks, Clarity ») - TEST de la logique PURE du calcul des stats d'arme (`src/lib/forge/statsArme.ts`) : somme des `investmentStats` (base arme + plugs actifs, bonus CONDITIONNELS exclus via `isConditionallyActive`), interpolation du groupe de stats (`scaledStats[].displayInterpolation`, arrondi entier), comparaison au contrôle de vérité (vraies stats du jeu, composant 304 = `statsJeuArme`), delta d'une simulation, aperçu au survol, et NON-RÉGRESSION (Article X : aucun nouveau champ exporté, la copie simulée reste nettoyable ; le score ne lit pas ces stats). Fausse base Manifest ; aucune donnée réelle de Bungie.
// EN: ADDED - tests for the pure weapon-stat calculation (lot 2): investment sums, stat-group interpolation, truth check vs the game's real stats, simulation delta, hover preview, and non-regression (nothing new exported).
import { calculerStatsArme, comparerStatsArme, interpolerAffichage, investissementPlug, apercuDeltaPlug, plugsEffectifsArme, nomStatArme } from "../../src/lib/forge/statsArme";
import { pieceExportable } from "../../src/lib/loadouts/pieceExportable";
import { appliquerSimulationPiece } from "../../src/lib/forge/appliquerSimulation";
import { creerFausseDb, T_OBJET } from "./fixtures/fauxManifest";
import type { GearPiece } from "../../src/types/build";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 700)); };

const LEGENDAIRE = 4008398120;
const BUCKET_ENERGIE = 2465295065;
// FR : stats d'essai : 9001 Impact, 9002 Portée, 9003 Stabilité, 9004 Maniement, 9005 Rechargement, 9010 Cadence (numérique), 9011 Taille du chargeur (numérique).
const def = (nom: string, extra: Record<string, unknown> = {}) => ({ displayProperties: { name: nom, icon: `/icons/${nom}.png`, description: "" }, ...extra });
const inv = (lignes: Array<[number, number, boolean?]>) => lignes.map(([statTypeHash, value, cond]) => ({ statTypeHash, value, ...(cond ? { isConditionallyActive: true } : {}) }));
const { db } = creerFausseDb({
  [T_OBJET]: {
    // FR : arme 5100 : base = investmentStats de la définition ; groupe de stats 9600.
    5100: def("Fusil calcul d'essai", { itemType: 3, itemTypeDisplayName: "Fusil automatique", inventory: { bucketTypeHash: BUCKET_ENERGIE, tierTypeHash: LEGENDAIRE },
      stats: { statGroupHash: 9600 },
      investmentStats: inv([[9001, 20], [9002, 55], [9003, 30], [9005, 48], [9010, 450]]) }),
    // FR : plugs : canons (7001 équipé, 7002 autre), chargeur, perk CONDITIONNEL « Frénésie » (7004), perk permanent (7005), pièce maîtresse (7006).
    7001: def("Canon A", { plug: { plugCategoryIdentifier: "barrels" }, investmentStats: inv([[9002, 10], [9003, -5]]) }),
    7002: def("Canon B", { plug: { plugCategoryIdentifier: "barrels" }, investmentStats: inv([[9002, 20], [9001, 2]]) }),
    7003: def("Chargeur A", { plug: { plugCategoryIdentifier: "magazines" }, investmentStats: inv([[9011, 6]]) }),
    7004: def("Frénésie", { plug: { plugCategoryIdentifier: "frames" }, investmentStats: inv([[9004, 100, true]]) }),
    7005: def("Trait permanent", { plug: { plugCategoryIdentifier: "frames" }, investmentStats: inv([[9003, 10]]) }),
    7006: def("Pièce maîtresse", { plug: { plugCategoryIdentifier: "v400.weapon.masterwork" }, investmentStats: inv([[9005, 10]]) }),
  },
  DestinyStatDefinition: { 9001: { displayProperties: { name: "Impact" } }, 9002: { displayProperties: { name: "Portée" } }, 9003: { displayProperties: { name: "Stabilité" } }, 9004: { displayProperties: { name: "Maniement" } }, 9005: { displayProperties: { name: "Vitesse de rechargement" } }, 9010: { displayProperties: { name: "Cadence de tir" } }, 9011: { displayProperties: { name: "Taille du chargeur" } } },
  DestinyStatGroupDefinition: { 9600: { maximumValue: 100, scaledStats: [
    { statHash: 9001, maximumValue: 100, displayAsNumeric: false, displayInterpolation: [{ value: 0, weight: 0 }, { value: 100, weight: 100 }] },
    { statHash: 9002, maximumValue: 100, displayAsNumeric: false, displayInterpolation: [{ value: 0, weight: 10 }, { value: 100, weight: 100 }] },
    { statHash: 9003, maximumValue: 100, displayAsNumeric: false, displayInterpolation: [{ value: 0, weight: 0 }, { value: 100, weight: 100 }] },
    { statHash: 9005, maximumValue: 100, displayAsNumeric: false, displayInterpolation: [{ value: 0, weight: 0 }, { value: 100, weight: 100 }] },
    { statHash: 9010, maximumValue: 900, displayAsNumeric: true },
    { statHash: 9011, maximumValue: 100, displayAsNumeric: true },
  ] } },
  DestinyItemTierTypeDefinition: { [LEGENDAIRE]: { displayProperties: { name: "Légendaire" } } },
});

const PLUGS = [7001, 7003, 7004, 7005, 7006];
const piece = {
  itemHash: 5100, itemInstanceId: "w1", nom: "Fusil calcul d'essai", slot: "energie", stats: {}, isExotic: false,
  perkHashes: PLUGS, perksParColonne: [{ socketIndex: 1, hash: 7001 }, { socketIndex: 2, hash: 7003 }, { socketIndex: 3, hash: 7004 }, { socketIndex: 4, hash: 7005 }, { socketIndex: 5, hash: 7006 }],
  // FR : « vérité » du jeu (composant 304) = ce que le calcul doit retrouver : Portée inv 65 → 10 + 90×0,65 = 68,5 → 69 (arrondi entier).
  statsJeuArme: { 9001: 20, 9002: 69, 9003: 35, 9005: 58, 9010: 450, 9011: 6 },
} as unknown as GearPiece;

// ---------- interpolation ----------
ok("INTERPOLATION linéaire par morceaux (méthode DIM) : hors bornes on sature, au milieu c'est la droite, sans points la valeur est brute",
  interpolerAffichage([{ value: 0, weight: 10 }, { value: 100, weight: 100 }], -5) === 10 &&
  interpolerAffichage([{ value: 0, weight: 10 }, { value: 100, weight: 100 }], 150) === 100 &&
  interpolerAffichage([{ value: 0, weight: 10 }, { value: 100, weight: 100 }], 50) === 55 &&
  interpolerAffichage(undefined, 42) === 42 && interpolerAffichage([], 42) === 42);

// ---------- calcul du roll réel ----------
const calc = calculerStatsArme(db as never, 5100, PLUGS);
ok("CALCUL DU ROLL RÉEL : investissement = base de l'arme (définition) + plugs actifs ; affichée = interpolation du groupe, arrondie (Portée : inv 65 → 68,5 → 69 ; Cadence/Chargeur numériques sans interpolation : valeur brute)",
  JSON.stringify(calc.investissement) === '{"9001":20,"9002":65,"9003":35,"9005":58,"9010":450,"9011":6}' &&
  JSON.stringify(calc.affichees) === '{"9001":20,"9002":69,"9003":35,"9005":58,"9010":450,"9011":6}', calc);
ok("BONUS CONDITIONNEL EXCLU : « Frénésie » (7004, `isConditionallyActive`) n'apporte AUCUN Maniement (9004) ni en investissement ni en affichée",
  !("9004" in calc.investissement) && !("9004" in calc.affichees) && JSON.stringify(investissementPlug(db as never, 7004)) === "{}", calc.investissement);

// ---------- contrôle de vérité (lot 1) ----------
const comp = comparerStatsArme(db as never, piece);
ok("CONTRÔLE DE VÉRITÉ : le calcul du roll réel ÉGALE les vraies stats du jeu (composant 304) sur chaque stat → conformeAuJeu, aucun « ≈ »",
  comp.aDesDonneesJeu && comp.conformeAuJeu && Object.keys(comp.approximatifs).length === 0 && comp.delta === undefined && JSON.stringify(comp.calculeReel) === JSON.stringify(calc.affichees), comp);
const pieceEcart = { ...piece, statsJeuArme: { ...piece.statsJeuArme, 9002: 70 } } as GearPiece;
const compEcart = comparerStatsArme(db as never, pieceEcart);
ok("CONTRÔLE DE VÉRITÉ, ÉCART : Portée du jeu 70 ≠ calculée 69 → conformeAuJeu faux, « ≈ » sur 9002 seulement",
  !compEcart.conformeAuJeu && compEcart.approximatifs[9002] === true && Object.keys(compEcart.approximatifs).length === 1, compEcart.approximatifs);

// ---------- simulation ----------
const sim = { 1: { choisi: 7002, effectif: 7002 } };
ok("PLUGS EFFECTIFS : la colonne simulée (prise 1) est remplacée par le `effectif` simulé (7002), les autres colonnes restent",
  JSON.stringify(plugsEffectifsArme(piece)) === JSON.stringify(PLUGS) && JSON.stringify(plugsEffectifsArme(piece, sim)) === JSON.stringify([7002, 7003, 7004, 7005, 7006]), plugsEffectifsArme(piece, sim));
const compSim = comparerStatsArme(db as never, piece, sim);
ok("DELTA DE LA SIMULATION (changer le canon 7001 → 7002) : calcul sur les valeurs interpolées — Portée 69 → 78 (Δ+9), Impact 20 → 22 (Δ+2), Stabilité 35 → 40 (Δ+5, le −5 de l'ancien canon disparaît) ; le calcul du roll réel reste conforme au jeu",
  compSim.conformeAuJeu && compSim.delta !== undefined && compSim.delta[9002] === 9 && compSim.delta[9001] === 2 && compSim.delta[9003] === 5 && compSim.delta[9005] === 0, compSim.delta);
ok("LA SIMULATION NE TOUCHE QUE LES BARRES CONCERNÉES : aucune stat hors {Impact, Portée, Stabilité} n'a de delta non nul ; Frénésie (conditionnel) toujours ignorée",
  Object.entries(compSim.delta ?? {}).filter(([, d]) => d !== 0).map(([h]) => Number(h)).sort((a, b) => a - b).join(",") === "9001,9002,9003" && !("9004" in (compSim.delta ?? {})), compSim.delta);

// ---------- aperçu au survol ----------
const apercu = apercuDeltaPlug(db as never, 5100, PLUGS, 7001, 7002);
ok("APERÇU AU SURVOL (remplacer le canon 7001 par 7002) : mêmes écarts affichés, ex. « Portée +9, Stabilité +5, Impact +2 »",
  apercu[9002] === 9 && apercu[9003] === 5 && apercu[9001] === 2 && apercu[9011] === 0, apercu);
ok("NOM DE STAT résolu via le Manifest (français) pour l'aperçu", nomStatArme(db as never, 9002) === "Portée" && nomStatArme(null, 9002) === "Statistique 9002");

// ---------- non-régression (Article X, critère 7) ----------
const simulee = appliquerSimulationPiece(piece, sim);
const exporteeSim = pieceExportable(simulee);
const exporteeReelle = pieceExportable(piece);
ok("NON-RÉGRESSION (Article X) : la copie simulée exportée a EXACTEMENT les mêmes champs que la pièce réelle exportée (aucun nouveau champ de stats calculées, `statsJeuArme` retiré des deux) — les exports sont identiques avec ou sans simulation de stats",
  JSON.stringify(Object.keys(exporteeSim).sort()) === JSON.stringify(Object.keys(exporteeReelle).sort()) && !("statsJeuArme" in exporteeSim) && !("statsJeuArme" in exporteeReelle) && !JSON.stringify(exporteeSim).includes("affichees") && !JSON.stringify(exporteeSim).includes("delta"), [Object.keys(exporteeSim).sort(), Object.keys(exporteeReelle).sort()]);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
