// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-0) - instantanés des optimisations actuelles. Après C2-0, REGENERER_INSTANTANES=1 est INTERDIT sauf décision d'Ory consignée au DEVLOG ; sans cette variable, un instantané manquant fait échouer la suite. Aucune durée mesurée n'est enregistrée. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-0) - snapshots of current optimizations. After C2-0, REGENERER_INSTANTANES=1 is FORBIDDEN unless Ory's decision is recorded in DEVLOG; without it, a missing snapshot fails the suite. No measured duration is recorded.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { optimiserArmures, optionsDePiece, type ParametresOptimisation, type ResultatOptimisation } from "../../src/lib/forge/optimiseurPieces";
import { optimiserBuild, SLOTS_ARMURE as SLOTS_BUILD, type EntreeOptimiseur, type EntreePiece, type ResultatOptimiseur } from "../../src/data/buildOptimizer";
import { ORDRE_STATS } from "../../src/data/libellesUI";
import type { GearPiece, StatBlock } from "../../src/types/build";
import { creerCasqueChatoyant } from "./fixtures/casqueChatoyant";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 900)); };
const CHEMIN = "tests/logique/instantanes/optimisations-reference.json";
const REGENERER = process.env.REGENERER_INSTANTANES === "1";
if (!REGENERER && !existsSync(CHEMIN)) {
  console.error(`❌ Instantané absent : ${CHEMIN}. Sa recréation silencieuse est interdite.`);
  process.exit(1);
}

interface ReferenceOptimisation { id: string; moteur: "optimiserArmures" | "optimiserBuild"; cas: string; entree: unknown; [cle: string]: unknown }
const references: ReferenceOptimisation[] = [];
const brutsArmures = new Map<string, ResultatOptimisation>();
const brutsBuild = new Map<string, ResultatOptimiseur>();
const { db, c1 } = creerCasqueChatoyant();
const stats = (o: Partial<StatBlock> = {}): StatBlock => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10, ...o });
const pieceActual = (id: string, slot: string, extra: Record<string, unknown> = {}) => ({
  ...c1,
  itemInstanceId: id,
  nom: `Pièce ${id}`,
  slot,
  classeRequise: "titan",
  origine: "coffre",
  ...extra,
}) as unknown as GearPiece;
const setActual = (prefixe: string) => (["casque", "gants"] as const).map((slot) => pieceActual(`${prefixe}-${slot}`, slot));

const ajouterArmures = (id: string, cas: string, pieces: GearPiece[], parametres: ParametresOptimisation) => {
  const entree = { ...parametres, delaiMs: 60000 };
  const brut = optimiserArmures(db, pieces, entree);
  brutsArmures.set(id, brut);
  references.push({
    id,
    moteur: "optimiserArmures",
    cas,
    entree: { pieces: pieces.map((p) => p.itemInstanceId), parametres: entree },
    exact: brut.exact,
    solutions: brut.solutions.map((s) => ({
      pieces: s.pieces.map(({ piece, option }) => {
        const optionIndex = optionsDePiece(db, piece).findIndex((o) => JSON.stringify(o) === JSON.stringify(option));
        return { itemInstanceId: piece.itemInstanceId, optionIndex, choix: option.choix };
      }),
      totaux: s.totaux,
      manque: s.manque,
      manqueParStat: s.manqueParStat,
      modifs: s.modifs,
    })),
    ecartees: brut.ecartees.map((e) => ({ itemInstanceId: e.piece.itemInstanceId, raison: e.raison })),
    slotsManquants: brut.slotsManquants,
  });
};

ajouterArmures("O1", "objectifs atteignables", setActual("o1"), { classe: "titan", prismatique: false, cibles: { arme: 50 } });
ajouterArmures("O2", "objectifs inatteignables", setActual("o2"), { classe: "titan", prismatique: false, cibles: { arme: 900 } });
const piecesO3 = [pieceActual("o3-casque", "casque"), pieceActual("o3-torse", "torse"), pieceActual("o3-exo-torse", "torse", { isExotic: true, rarete: "Exotique", stats: stats({ arme: 95 }) })];
ajouterArmures("O3", "exotique choix via la sélection actuelle", piecesO3, { classe: "titan", prismatique: true, cibles: { arme: 120 } });
const piecesO4 = [pieceActual("o4-casque", "casque"), pieceActual("o4-torse", "torse"), pieceActual("o4-exo-torse", "torse", { isExotic: true, rarete: "Exotique", stats: stats({ arme: 95 }) })];
ajouterArmures("O4", "exotique aucune via exclues, comme OptimiseurArmures.tsx", piecesO4, { classe: "titan", prismatique: true, cibles: { arme: 120 }, exclues: ["o4-exo-torse"] });
ajouterArmures("O5", "pièce imposée par verrous", [pieceActual("o5-casque", "casque"), pieceActual("o5-casque-b", "casque", { stats: stats({ arme: 40 }) }), pieceActual("o5-torse", "torse")], { classe: "titan", prismatique: false, cibles: { arme: 65 }, verrous: { casque: "o5-casque-b" } });
ajouterArmures("O6", "doctrine non prismatique", [pieceActual("o6-casque", "casque"), pieceActual("o6-marque", "marque"), pieceActual("o6-marque-exo", "marque", { isExotic: true, rarete: "Exotique", stats: stats({ arme: 95 }) })], { classe: "titan", prismatique: false, cibles: { arme: 120 } });

const pieceLeg = (id: string, slot: EntreePiece["slot"], valeurs: Partial<StatBlock>, extra: Partial<EntreePiece> = {}): EntreePiece => ({
  id,
  slot,
  stats: valeurs,
  isExotic: false,
  estMasterwork: false,
  rarete: "Légendaire",
  classeRequise: "chasseur",
  origine: "coffre",
  ...extra,
});
const pieceExo = (id: string, slot: EntreePiece["slot"], valeurs: Partial<StatBlock>, extra: Partial<EntreePiece> = {}): EntreePiece => ({ ...pieceLeg(id, slot, valeurs, extra), isExotic: true, rarete: "Exotique", nom: id });
const setBuild = (prefixe: string, valeurs: (slot: EntreePiece["slot"]) => Partial<StatBlock>) => SLOTS_BUILD.map((slot) => pieceLeg(`${prefixe}-${slot}`, slot, valeurs(slot)));
const entreeBuild = (o: Partial<EntreeOptimiseur>): EntreeOptimiseur => ({ pieces: [], classe: "chasseur", minimums: {}, priorites: [...ORDRE_STATS], modeExotique: "aucun", masterwork: "aucun", ...o });
const ajouterBuild = (id: string, cas: string, entree: EntreeOptimiseur) => {
  const brut = optimiserBuild(entree);
  brutsBuild.set(id, brut);
  references.push({
    id,
    moteur: "optimiserBuild",
    cas,
    entree,
    atteignable: brut.atteignable,
    groupes: brut.groupes.map((g) => ({
      exotiqueId: g.exotiqueId,
      ensembles: g.sets.map((s) => ({ pieces: s.pieces, paliers: s.paliers, paliersSansMasterwork: s.paliersSansMasterwork, rang: s.rang })),
    })),
  });
};

ajouterBuild("O7", "minimums atteignables", entreeBuild({
  pieces: [
    ...setBuild("o7-faible", () => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 })),
    ...setBuild("o7-fort", () => ({ sante: 10, melee: 10, grenade: 10, super: 60, classe: 10, arme: 10 })),
  ],
  minimums: { super: 30 },
  priorites: ["super", "sante", "melee", "grenade", "classe", "arme"],
}));
ajouterBuild("O8", "minimums inatteignables", entreeBuild({
  pieces: setBuild("o8-faible", () => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 })),
  minimums: { sante: 100, super: 100 },
}));
const piecesExotiquesO9 = [
  ...setBuild("o9-leg", () => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 })),
  pieceExo("o9-exo-casque", "casque", { sante: 20, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 }),
  pieceExo("o9-exo-gants", "gants", { sante: 10, melee: 20, grenade: 10, super: 10, classe: 10, arme: 10 }),
];
ajouterBuild("O9", "modeExotique tous", entreeBuild({ pieces: piecesExotiquesO9, modeExotique: "tous" }));
ajouterBuild("O10", "modeExotique aucun", entreeBuild({ pieces: piecesExotiquesO9.map((p) => ({ ...p, id: p.id.replace("o9-", "o10-") })), modeExotique: "aucun" }));
const piecesO11 = [
  ...setBuild("o11-leg", () => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 })),
  pieceExo("o11-exo-fixe", "casque", { sante: 30, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 }),
  pieceExo("o11-exo-autre", "casque", { sante: 10, melee: 60, grenade: 10, super: 10, classe: 10, arme: 10 }),
];
ajouterBuild("O11", "modeExotique fixe", entreeBuild({ pieces: piecesO11, modeExotique: "fixe", exotiqueFixe: "o11-exo-fixe" }));
ajouterBuild("O12", "masterwork legendaire", entreeBuild({
  pieces: [
    pieceExo("o12-exo-casque", "casque", { sante: 58, melee: 25, grenade: 20, super: 20, classe: 20, arme: 20 }, { statsIntrinseques: { sante: 58, melee: 5, grenade: 20, super: 20, classe: 20, arme: 20 } }),
    ...SLOTS_BUILD.filter((slot) => slot !== "casque").map((slot) => pieceLeg(`o12-leg-${slot}`, slot, { sante: 0, melee: 0, grenade: 0, super: 0, classe: 0, arme: 0 }, { statsIntrinseques: { sante: 0, melee: 0, grenade: 0, super: 0, classe: 0, arme: 0 } })),
  ],
  minimums: { melee: 25 },
  modeExotique: "fixe",
  exotiqueFixe: "o12-exo-casque",
  masterwork: "legendaire",
}));

for (const reference of references) {
  const nbSolutions = reference.moteur === "optimiserArmures"
    ? (reference.solutions as unknown[]).length
    : (reference.groupes as Array<{ ensembles: unknown[] }>).reduce((n, g) => n + g.ensembles.length, 0);
  ok(`${reference.id} : nombre de solutions attendu (${nbSolutions})`, reference.id === "O8" ? nbSolutions === 0 : nbSolutions >= 1, nbSolutions);
}
ok("O1 à O6 : résultat exact avec le grand delaiMs", ["O1", "O2", "O3", "O4", "O5", "O6"].every((id) => brutsArmures.get(id)?.exact === true), Object.fromEntries([...brutsArmures].map(([id, r]) => [id, r.exact])));
ok("O1 : tous les objectifs sont atteints", brutsArmures.get("O1")!.solutions.length > 0 && brutsArmures.get("O1")!.solutions.every((s) => s.manque === 0));
ok("O2 : les objectifs sont inatteignables et le manque est relevé", brutsArmures.get("O2")!.solutions.length > 0 && brutsArmures.get("O2")!.solutions.every((s) => s.manque > 0));
ok("O3 : le choix de l'outil peut retenir l'exotique", brutsArmures.get("O3")!.solutions.some((s) => s.pieces.some((p) => p.piece.itemInstanceId === "o3-exo-torse")));
ok("O4 : aucune pièce exotique n'est retenue", brutsArmures.get("O4")!.solutions.length > 0 && brutsArmures.get("O4")!.solutions.every((s) => s.pieces.every((p) => !p.piece.isExotic)));
ok("O5 : chaque solution garde la pièce imposée", brutsArmures.get("O5")!.solutions.length > 0 && brutsArmures.get("O5")!.solutions.every((s) => s.pieces.find((p) => p.piece.slot === "casque")?.piece.itemInstanceId === "o5-casque-b"));
ok("O6 : l'objet de classe exotique est écarté avec sa raison prismatique", brutsArmures.get("O6")!.ecartees.some((e) => e.piece.itemInstanceId === "o6-marque-exo" && e.raison.includes("prismatique")) && brutsArmures.get("O6")!.solutions.every((s) => s.pieces.every((p) => p.piece.itemInstanceId !== "o6-marque-exo")));
ok("O7 : le set fort Super est retenu et les minimums sont atteignables", brutsBuild.get("O7")!.atteignable && brutsBuild.get("O7")!.groupes[0]?.sets[0]?.pieces.every((id) => id.startsWith("o7-fort-")) === true);
ok("O8 : aucun ensemble ne satisfait les minimums", !brutsBuild.get("O8")!.atteignable && brutsBuild.get("O8")!.groupes.every((g) => g.sets.length === 0));
ok("O9 : un groupe avec solution par exotique", brutsBuild.get("O9")!.groupes.length === 2 && brutsBuild.get("O9")!.groupes.every((g) => g.sets.length === 1 && g.sets[0].exotiqueId === g.exotiqueId));
ok("O10 : le groupe sans exotique exclut tous les exotiques", brutsBuild.get("O10")!.groupes.length === 1 && brutsBuild.get("O10")!.groupes[0].exotiqueId === null && brutsBuild.get("O10")!.groupes[0].sets[0]?.pieces.every((id) => !id.includes("exo")) === true);
ok("O11 : seul l'exotique fixé est retenu", brutsBuild.get("O11")!.groupes.length === 1 && brutsBuild.get("O11")!.groupes[0].exotiqueId === "o11-exo-fixe" && brutsBuild.get("O11")!.groupes[0].sets[0]?.pieces.includes("o11-exo-fixe") === true && !brutsBuild.get("O11")!.groupes[0].sets[0]?.pieces.includes("o11-exo-autre"));
const indexMelee = ORDRE_STATS.indexOf("melee");
const setO12 = brutsBuild.get("O12")!.groupes[0]?.sets[0];
ok("O12 : les légendaires reçoivent le bonus, pas l'exotique", brutsBuild.get("O12")!.atteignable && setO12?.paliers[indexMelee] === 7 && setO12.paliersSansMasterwork[indexMelee] === 3, setO12 && { paliers: setO12.paliers, sans: setO12.paliersSansMasterwork });

if (REGENERER) {
  const structureValide = references.length === 12 && res.every(Boolean);
  if (structureValide) writeFileSync(CHEMIN, `${JSON.stringify({ references }, null, 2)}\n`);
  ok("instantané des optimisations généré une fois sur le code actuel", structureValide, CHEMIN);
} else {
  const instantane = JSON.parse(readFileSync(CHEMIN, "utf8")) as { references: ReferenceOptimisation[] };
  for (const reference of references) {
    const attendu = instantane.references.find((r) => r.id === reference.id);
    ok(`${reference.id} : optimisation et ordre identiques à l'instantané`, JSON.stringify(reference) === JSON.stringify(attendu), { obtenu: reference, attendu });
  }
  ok("instantané optimisations : exactement O1 à O12, sans ajout ni retrait", instantane.references.length === 12 && instantane.references.every((r, i) => r.id === `O${i + 1}`), instantane.references.map((r) => r.id));
}

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
