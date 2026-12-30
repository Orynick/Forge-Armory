// FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9a) - TESTS du moteur fusionné `src/lib/forge/optimiseurFusionne.ts` (pur, sans écran). Garde-fou O1 à O12 (spec §2.9/§2.10) : `optimiser()` rend les mêmes pièces, dans le même ordre, avec les mêmes options/totaux que le moteur d'origine appelé directement, et que l'instantané `optimisations-reference.json` (lu, jamais modifié). Puis masterwork en mode valeurs (B), exotique (C), mode minimums (D) et pureté (E). Les constructeurs de pièces sont RECOPIÉS de `optimisations-reference.test.ts` (exporter un utilitaire de ce fichier est interdit). / EN: ⚠️ ADDED - tests of the merged engine `optimiseurFusionne.ts` (pure, no screen). Guard O1–O12: `optimiser()` returns the same pieces, in the same order, with the same options/totals as the original engine called directly and as the snapshot. Then masterwork in "valeurs" mode (B), exotic (C), "minimums" mode (D) and purity (E).
import { readFileSync } from "node:fs";
import { optimiser, type ReglagesOptimiseur, type SolutionFusionnee } from "../../src/lib/forge/optimiseurFusionne";
import { optimiserArmures, optionsDePiece, type ParametresOptimisation } from "../../src/lib/forge/optimiseurPieces";
import { bonusMasterworkHypothetique, optimiserBuild, pieceVersEntree, SLOTS_ARMURE as SLOTS_BUILD, type EntreeOptimiseur, type EntreePiece } from "../../src/data/buildOptimizer";
import { ORDRE_STATS } from "../../src/data/libellesUI";
import type { GearPiece, StatBlock, StatKey } from "../../src/types/build";
import { prioritesPourMoteur } from "../../src/lib/forge/prioritesOptimiseur";   // ⚠️ AJOUT (28/12/2026, C2-9b2) : garde-fou d'équivalence écran ↔ moteur. / EN: screen ↔ engine equivalence guard.
import { creerCasqueChatoyant } from "./fixtures/casqueChatoyant";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 900)); };

/** FR : égalité profonde (ordre des clés indifférent ; les clés à `undefined` sont ignorées, comme un JSON round-trip). / EN: deep equality (key order irrelevant; `undefined`-valued keys are ignored, like a JSON round-trip). */
function egal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  const ka = Object.keys(a as object).filter((k) => (a as Record<string, unknown>)[k] !== undefined);
  const kb = Object.keys(b as object).filter((k) => (b as Record<string, unknown>)[k] !== undefined);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => egal((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

const { db, c1 } = creerCasqueChatoyant();
const stats = (o: Partial<StatBlock> = {}): StatBlock => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10, ...o });
// FR : recopié de `optimisations-reference.test.ts`. / EN: copied from `optimisations-reference.test.ts`.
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
const piecesO3 = [pieceActual("o3-casque", "casque"), pieceActual("o3-torse", "torse"), pieceActual("o3-exo-torse", "torse", { isExotic: true, rarete: "Exotique", stats: stats({ arme: 95 }) })];
const piecesO4 = [pieceActual("o4-casque", "casque"), pieceActual("o4-torse", "torse"), pieceActual("o4-exo-torse", "torse", { isExotic: true, rarete: "Exotique", stats: stats({ arme: 95 }) })];
const piecesO6 = [pieceActual("o6-casque", "casque"), pieceActual("o6-marque", "marque"), pieceActual("o6-marque-exo", "marque", { isExotic: true, rarete: "Exotique", stats: stats({ arme: 95 }) })];
// FR : recopiés de `optimisations-reference.test.ts` (cas O7 à O12, moteur build). / EN: copied (cases O7–O12, build engine).
const pieceLeg = (id: string, slot: EntreePiece["slot"], valeurs: Partial<StatBlock>, extra: Partial<EntreePiece> = {}): EntreePiece => ({
  id, slot, stats: valeurs, isExotic: false, estMasterwork: false, rarete: "Légendaire", classeRequise: "chasseur", origine: "coffre", ...extra,
});
const pieceExo = (id: string, slot: EntreePiece["slot"], valeurs: Partial<StatBlock>, extra: Partial<EntreePiece> = {}): EntreePiece => ({ ...pieceLeg(id, slot, valeurs, extra), isExotic: true, rarete: "Exotique", nom: id });
const setBuild = (prefixe: string, valeurs: (slot: EntreePiece["slot"]) => Partial<StatBlock>) => SLOTS_BUILD.map((slot) => pieceLeg(`${prefixe}-${slot}`, slot, valeurs(slot)));
const entreeBuild = (o: Partial<EntreeOptimiseur>): EntreeOptimiseur => ({ pieces: [], classe: "chasseur", minimums: {}, priorites: [...ORDRE_STATS], modeExotique: "aucun", masterwork: "aucun", ...o });
const entreesO7 = entreeBuild({
  pieces: [
    ...setBuild("o7-faible", () => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 })),
    ...setBuild("o7-fort", () => ({ sante: 10, melee: 10, grenade: 10, super: 60, classe: 10, arme: 10 })),
  ],
  minimums: { super: 30 },
  priorites: ["super", "sante", "melee", "grenade", "classe", "arme"],
});
const entreesO8 = entreeBuild({
  pieces: setBuild("o8-faible", () => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 })),
  minimums: { sante: 100, super: 100 },
});
const piecesExotiquesO9 = [
  ...setBuild("o9-leg", () => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 })),
  pieceExo("o9-exo-casque", "casque", { sante: 20, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 }),
  pieceExo("o9-exo-gants", "gants", { sante: 10, melee: 20, grenade: 10, super: 10, classe: 10, arme: 10 }),
];
const entreesO9 = entreeBuild({ pieces: piecesExotiquesO9, modeExotique: "tous" });
const entreesO10 = entreeBuild({ pieces: piecesExotiquesO9.map((p) => ({ ...p, id: p.id.replace("o9-", "o10-") })), modeExotique: "aucun" });
const entreesO11 = entreeBuild({
  pieces: [
    ...setBuild("o11-leg", () => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 })),
    pieceExo("o11-exo-fixe", "casque", { sante: 30, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 }),
    pieceExo("o11-exo-autre", "casque", { sante: 10, melee: 60, grenade: 10, super: 10, classe: 10, arme: 10 }),
  ],
  modeExotique: "fixe",
  exotiqueFixe: "o11-exo-fixe",
});
const entreesO12 = entreeBuild({
  pieces: [
    pieceExo("o12-exo-casque", "casque", { sante: 58, melee: 25, grenade: 20, super: 20, classe: 20, arme: 20 }, { statsIntrinseques: { sante: 58, melee: 5, grenade: 20, super: 20, classe: 20, arme: 20 } }),
    ...SLOTS_BUILD.filter((slot) => slot !== "casque").map((slot) => pieceLeg(`o12-leg-${slot}`, slot, { sante: 0, melee: 0, grenade: 0, super: 0, classe: 0, arme: 0 }, { statsIntrinseques: { sante: 0, melee: 0, grenade: 0, super: 0, classe: 0, arme: 0 } })),
  ],
  minimums: { melee: 25 },
  modeExotique: "fixe",
  exotiqueFixe: "o12-exo-casque",
  masterwork: "legendaire",
});

/** FR : convertit une `EntreePiece` en `GearPiece` telle que `pieceVersEntree` redonne EXACTEMENT l'entrée (contrôlé). / EN: converts an `EntreePiece` to a `GearPiece` such that `pieceVersEntree` gives back EXACTLY the input (checked). */
const gearDepuisEntree = (e: EntreePiece): GearPiece => ({
  ...(e.id.startsWith("hash:") ? { itemInstanceId: undefined, itemHash: Number(e.id.slice(5)) } : { itemInstanceId: e.id, itemHash: 1 }),
  nom: e.nom,
  slot: e.slot,
  stats: e.stats,
  perkHashes: [],
  isExotic: e.isExotic,
  estMasterwork: e.estMasterwork,
  statsIntrinseques: e.statsIntrinseques,
  rarete: e.rarete,
  classeRequise: e.classeRequise,
  origine: e.origine,
}) as unknown as GearPiece;

// ---------- instantané (lecture seule) ----------
const instantane = JSON.parse(readFileSync("tests/logique/instantanes/optimisations-reference.json", "utf8")) as { references: Array<Record<string, unknown>> };
const ref = (id: string) => instantane.references.find((r) => r.id === id) as Record<string, unknown>;

// ---------- A. garde-fou O1 à O12 ----------
/** FR : compare une solution fusionnée (mode valeurs) à une solution `optimiserArmures` directe : ids, choix d'options, totaux, manque. / EN: compares a merged solution ("valeurs") to a direct `optimiserArmures` solution. */
function memesSolutionsValeurs(f: SolutionFusionnee[], d: Array<{ pieces: Array<{ piece: GearPiece; option: { choix: unknown } }>; totaux: unknown; manque: number }>): boolean {
  if (f.length !== d.length) return false;
  return f.every((s, i) => {
    const ds = d[i];
    return s.pieces.length === ds.pieces.length
      && s.pieces.every((p, j) => p.piece.itemInstanceId === ds.pieces[j].piece.itemInstanceId && JSON.stringify(p.option?.choix) === JSON.stringify(ds.pieces[j].option.choix))
      && egal(s.totaux, ds.totaux)
      && s.manque === ds.manque;
  });
}

function casValeurs(id: string, pieces: GearPiece[], p: ParametresOptimisation, exotique: ReglagesOptimiseur["exotique"], exotiqueDuBuild: string | null = null) {
  const direct = optimiserArmures(db, pieces, { ...p, delaiMs: 60000 });
  const fusion = optimiser(db, pieces, { mode: "valeurs", classe: p.classe as "titan", prismatique: !!p.prismatique, masterwork: "aucun", exotique, objectifs: p.cibles as ReglagesOptimiseur["objectifs"], priorites: [...ORDRE_STATS], delaiMs: 60000 }, exotiqueDuBuild);
  ok(`${id} : mode « valeurs » = optimiserArmures appelé directement (mêmes ids, mêmes choix, mêmes totaux, même manque, même ordre)`,
    !fusion.exotiqueIntrouvable && memesSolutionsValeurs(fusion.solutions, direct.solutions) && fusion.exact === direct.exact,
    { fusion: fusion.solutions.map((s) => s.pieces.map((p) => p.piece.itemInstanceId)), direct: direct.solutions.map((s) => s.pieces.map((p) => p.piece.itemInstanceId)) });
  // FR : comparaison à l'instantané (ids + optionIndex + choix + totaux + manque). / EN: comparison to the snapshot.
  const r = ref(id) as { solutions: Array<{ pieces: Array<{ itemInstanceId: string; optionIndex: number; choix: unknown }>; totaux: unknown; manque: number }> };
  const dansInstantane = fusion.solutions.every((s, i) => {
    const rs = r.solutions[i];
    return rs && s.pieces.every((p, j) => {
      const optionIndex = optionsDePiece(db, p.piece).findIndex((o) => JSON.stringify(o) === JSON.stringify(p.option));
      return p.piece.itemInstanceId === rs.pieces[j].itemInstanceId && optionIndex === rs.pieces[j].optionIndex && JSON.stringify(p.option?.choix) === JSON.stringify(rs.pieces[j].choix);
    }) && egal(s.totaux, rs.totaux) && s.manque === rs.manque;
  }) && fusion.solutions.length === r.solutions.length;
  ok(`${id} : identique à l'instantané optimisations-reference.json (ids, optionIndex, choix, totaux, manque)`, dansInstantane, { fusion: fusion.solutions.map((s) => [s.totaux, s.manque]), instantane: r.solutions.map((s) => [s.totaux, s.manque]) });
}

casValeurs("O1", setActual("o1"), { classe: "titan", prismatique: false, cibles: { arme: 50 } }, { genre: "outil" });
casValeurs("O2", setActual("o2"), { classe: "titan", prismatique: false, cibles: { arme: 900 } }, { genre: "outil" });
casValeurs("O3", piecesO3, { classe: "titan", prismatique: true, cibles: { arme: 120 } }, { genre: "outil" });
casValeurs("O4", piecesO4, { classe: "titan", prismatique: true, cibles: { arme: 120 }, exclues: ["o4-exo-torse"] }, { genre: "aucune" });
casValeurs("O6", piecesO6, { classe: "titan", prismatique: false, cibles: { arme: 120 } }, { genre: "outil" });

// FR : O5 (pièce NON exotique imposée par verrous) n'est pas exprimable par les réglages : remplacé par « precis » puis « monBuild » sur une pièce exotique, comparés à `optimiserArmures` + `verrous`. / EN: O5 (non-exotic piece locked via `verrous`) is not expressible in the settings: replaced by "precis" then "monBuild" on an exotic piece, compared to `optimiserArmures` + `verrous`.
{
  const p: ParametresOptimisation = { classe: "titan", prismatique: true, cibles: { arme: 120 }, delaiMs: 60000 };
  const direct = optimiserArmures(db, piecesO3, { ...p, verrous: { torse: "o3-exo-torse" } });
  const fusionPrecis = optimiser(db, piecesO3, { mode: "valeurs", classe: "titan", prismatique: true, masterwork: "aucun", exotique: { genre: "precis", itemInstanceId: "o3-exo-torse" }, objectifs: { arme: 120 }, priorites: [...ORDRE_STATS], delaiMs: 60000 }, null);
  ok("O5 (remplacé) : « precis » sur l'exotique o3-exo-torse = optimiserArmures avec verrous { torse: id } (mêmes ids/choix/totaux/manque)",
    !fusionPrecis.exotiqueIntrouvable && memesSolutionsValeurs(fusionPrecis.solutions, direct.solutions),
    { fusion: fusionPrecis.solutions.map((s) => s.pieces.map((x) => x.piece.itemInstanceId)), direct: direct.solutions.map((s) => s.pieces.map((x) => x.piece.itemInstanceId)) });
  const fusionMonBuild = optimiser(db, piecesO3, { mode: "valeurs", classe: "titan", prismatique: true, masterwork: "aucun", exotique: { genre: "monBuild" }, objectifs: { arme: 120 }, priorites: [...ORDRE_STATS], delaiMs: 60000 }, "o3-exo-torse");
  ok("O5 (remplacé) : « monBuild » avec exotiqueDuBuild = id = idem verrous", !fusionMonBuild.exotiqueIntrouvable && memesSolutionsValeurs(fusionMonBuild.solutions, direct.solutions));
}

/** FR : compare les solutions fusionnées (mode minimums) à `optimiserBuild` direct : mêmes ids, dans l'ordre des groupes puis des ensembles. / EN: compares merged solutions ("minimums") to direct `optimiserBuild`: same ids, in group order then set order. */
function casMinimums(id: string, entree: EntreeOptimiseur, exotique: ReglagesOptimiseur["exotique"]) {
  const gear = entree.pieces.map(gearDepuisEntree);
  ok(`${id} : pieceVersEntree(gearDepuisEntree(e)) redonne exactement e (pour chaque pièce du cas)`,
    entree.pieces.every((e) => egal(pieceVersEntree(gearDepuisEntree(e)), e)),
    entree.pieces.filter((e) => !egal(pieceVersEntree(gearDepuisEntree(e)), e)).map((e) => e.id));
  const direct = optimiserBuild(entree);
  const fusion = optimiser(db, gear, {
    mode: "minimums", classe: entree.classe, prismatique: true, masterwork: entree.masterwork ?? "aucun",
    exotique, objectifs: entree.minimums, priorites: entree.priorites,
  }, null);
  const idsDirect: string[] = [];
  const totauxDirect: Record<string, number>[] = [];
  for (const g of direct.groupes) for (const s of g.sets) {
    idsDirect.push(...s.pieces);
    const t: Record<string, number> = { sante: 0, melee: 0, grenade: 0, super: 0, classe: 0, arme: 0 };
    for (const idPiece of s.pieces) {
      const e = entree.pieces.find((p) => p.id === idPiece)!;
      for (const k of ORDRE_STATS) t[k] += e.stats[k] ?? 0;
      const bonus = bonusMasterworkHypothetique(entree.masterwork ?? "aucun", e);
      for (const k of ORDRE_STATS) t[k] += bonus[k] ?? 0;
    }
    totauxDirect.push(t);
  }
  const idsFusion = fusion.solutions.flatMap((s) => s.pieces.map((p) => pieceVersEntree(p.piece).id));
  ok(`${id} : mode « minimums » = optimiserBuild appelé directement (mêmes ids, même ordre groupes × ensembles)`,
    !fusion.exotiqueIntrouvable && fusion.exact === true && JSON.stringify(idsFusion) === JSON.stringify(idsDirect) && fusion.solutions.length === totauxDirect.length
    && fusion.solutions.every((s, i) => egal(s.totaux, totauxDirect[i])),
    { fusion: idsFusion, direct: idsDirect });
  // FR : comparaison à l'instantané (ordre des groupes/ensembles et ids). / EN: snapshot comparison.
  const r = ref(id) as { groupes: Array<{ exotiqueId: string | null; ensembles: Array<{ pieces: string[] }> }> };
  const idsInst = r.groupes.flatMap((g) => g.ensembles.flatMap((s) => s.pieces));
  ok(`${id} : identique à l'instantané (groupes, ensembles, ids dans l'ordre)`, JSON.stringify(idsFusion) === JSON.stringify(idsInst), { fusion: idsFusion, instantane: idsInst });
  ok(`${id} : libelleExotique = nomExotique du groupe (ou null), origine « minimums », aucune option`,
    fusion.solutions.every((s, i) => s.origine === "minimums" && s.pieces.every((p) => p.option === undefined))
    && fusion.solutions.every((s) => {
      const g = direct.groupes.find((gr) => gr.sets.some((st) => st.pieces.every((idP) => s.pieces.some((p) => pieceVersEntree(p.piece).id === idP))));
      return s.libelleExotique === ((g?.nomExotique) ?? null);
    }));
}

casMinimums("O7", entreesO7, { genre: "aucune" });
casMinimums("O8", entreesO8, { genre: "aucune" });
casMinimums("O9", entreesO9, { genre: "outil" });
casMinimums("O10", entreesO10, { genre: "aucune" });
casMinimums("O11", entreesO11, { genre: "precis", itemInstanceId: "o11-exo-fixe" });
casMinimums("O12", entreesO12, { genre: "precis", itemInstanceId: "o12-exo-casque" });

// ---------- B. masterwork en mode valeurs ----------
{
  const piecesB = setActual("b");
  const p: ParametresOptimisation = { classe: "titan", prismatique: false, cibles: { arme: 50 }, delaiMs: 60000 };
  const sans = optimiserArmures(db, piecesB, p);
  const aucun = optimiserArmures(db, piecesB, { ...p, masterwork: "aucun" });
  ok("B1 : masterwork « aucun » = résultat IDENTIQUE à sans le paramètre (JSON.stringify égal, options comprises)",
    JSON.stringify(sans) === JSON.stringify(aucun));
  const fusion = optimiser(db, piecesB, { mode: "valeurs", classe: "titan", prismatique: false, masterwork: "aucun", exotique: { genre: "outil" }, objectifs: { arme: 50 }, priorites: [...ORDRE_STATS], delaiMs: 60000 }, null);
  ok("B1 : `optimiser()` avec masterwork « aucun » = optimiserArmures sans masterwork (mêmes ids/choix/totaux/manque)",
    memesSolutionsValeurs(fusion.solutions, sans.solutions));
}
{
  // FR : une seule combinaison possible (une pièce par emplacement). / EN: a single possible combination (one piece per slot).
  const slots = ["casque", "gants", "torse", "jambes", "marque"] as const;
  const piecesB2 = slots.map((slot, i) => pieceActual(`b2-${slot}`, slot, { stats: stats({ arme: 10 + i }), ...(slot === "marque" ? { estMasterwork: true } : {}) }));
  const p: ParametresOptimisation = { classe: "titan", prismatique: false, cibles: { arme: 100 }, delaiMs: 60000 };
  const sans = optimiserArmures(db, piecesB2, p);
  const fusion = optimiser(db, piecesB2, { mode: "valeurs", classe: "titan", prismatique: false, masterwork: "tout", exotique: { genre: "outil" }, objectifs: { arme: 100 }, priorites: [...ORDRE_STATS], delaiMs: 60000 }, null);
  // FR : le bonus est ajouté à TOUTES les options d'une pièce → le choix d'option ne change pas (une seule combinaison de pièces) : totaux = totaux sans masterwork + somme des bonus. / EN: the bonus is added to EVERY option of a piece → the option choice is unchanged (single piece combination): totals = totals without masterwork + sum of bonuses.
  const attendu: Record<string, number> = { ...sans.solutions[0].totaux };
  for (const piece of piecesB2) {
    const bonus = bonusMasterworkHypothetique("tout", pieceVersEntree(piece));
    if (Object.keys(bonus).length > 0) for (const k of ORDRE_STATS) attendu[k] += bonus[k] ?? 0;
  }
  ok("B2 : masterwork « tout », une seule combinaison → totaux = totaux sans masterwork + somme des bonus des pièces NON masterworkées ; masterworkSuppose true sauf pièce masterworkée",
    fusion.solutions.length === 1 && sans.solutions.length === 1 && egal(fusion.solutions[0].totaux, attendu)
    && fusion.solutions[0].pieces.every((p) => p.masterworkSuppose === !p.piece.estMasterwork)
    && fusion.solutions[0].pieces.some((p) => p.masterworkSuppose === false),
    { obtenu: fusion.solutions[0]?.totaux, attendu, suppose: fusion.solutions[0]?.pieces.map((p) => p.masterworkSuppose) });
}
{
  // FR : « legendaire » : l'exotique non masterworkée ne reçoit rien, la légendaire non masterworkée reçoit le bonus. / EN: "legendaire": the non-masterworked exotic gets nothing, the non-masterworked legendary does.
  const slots = ["casque", "gants", "torse", "jambes", "marque"] as const;
  const piecesB3 = [
    pieceActual("b3-exo", "casque", { isExotic: true, rarete: "Exotique", stats: stats({ arme: 30 }) }),
    ...slots.filter((s) => s !== "casque").map((slot) => pieceActual(`b3-${slot}`, slot, { stats: stats({ arme: 10 }) })),
  ];
  const p: ParametresOptimisation = { classe: "titan", prismatique: true, cibles: { arme: 100 }, delaiMs: 60000 };
  const sans = optimiserArmures(db, piecesB3, { ...p });
  const fusion = optimiser(db, piecesB3, { mode: "valeurs", classe: "titan", prismatique: true, masterwork: "legendaire", exotique: { genre: "outil" }, objectifs: { arme: 100 }, priorites: [...ORDRE_STATS], delaiMs: 60000 }, null);
  const exo = fusion.solutions[0]?.pieces.find((p) => p.piece.isExotic);
  const leg = fusion.solutions[0]?.pieces.find((p) => !p.piece.isExotic);
  const bonusLeg = leg ? bonusMasterworkHypothetique("legendaire", pieceVersEntree(leg.piece)) : {};
  const bonusTotalArme = fusion.solutions[0]?.pieces.reduce((s, p) => s + (p.masterworkSuppose ? (bonusMasterworkHypothetique("legendaire", pieceVersEntree(p.piece)).arme ?? 0) : 0), 0) ?? 0;
  ok("B3 : « legendaire » → l'exotique non masterworkée a masterworkSuppose=false (aucun bonus), les légendaires non masterworkées ont true ; totaux.arme = totaux sans masterwork + bonus arme des seules légendaires",
    !!exo && exo.masterworkSuppose === false && !!leg && leg.masterworkSuppose === true && Object.keys(bonusLeg).length > 0
    && fusion.solutions[0].totaux.arme === sans.solutions[0].totaux.arme + bonusTotalArme,
    { exo: exo?.masterworkSuppose, leg: leg?.masterworkSuppose, totauxArme: fusion.solutions[0]?.totaux.arme, attendu: sans.solutions[0]?.totaux.arme + bonusTotalArme });
}
{
  // FR : le bonus peut faire changer le choix : A (casque, masterworké, arme 28) bat B (arme 27) SANS bonus ; AVEC « tout », B gagne +2 arme et dépasse A. / EN: the bonus can flip the choice: A (helmet, masterworked, arme 28) beats B (arme 27) WITHOUT bonus; WITH "tout", B gains +2 arme and overtakes A.
  // FR : pièces SANS sockets de mods (hash absent du Manifest) → UNE seule option par pièce, stats = stats lues : seul le bonus masterwork peut changer le classement. / EN: pieces WITHOUT mod sockets (hash absent from the Manifest) → ONE option per piece, stats = read stats: only the masterwork bonus can change the ranking.
  const sansSockets = (id: string, slot: string, extra: Record<string, unknown> = {}) => ({
    itemHash: 999999, itemInstanceId: id, nom: id, slot, classeRequise: "titan", origine: "coffre",
    perkHashes: [] as number[], isExotic: false, rarete: "Légendaire", stats: stats(), ...extra,
  }) as unknown as GearPiece;
  const piecesB4 = [
    sansSockets("b4-a", "casque", { stats: stats({ arme: 28 }), estMasterwork: true }),
    sansSockets("b4-b", "casque", { stats: stats({ arme: 27 }) }),
    sansSockets("b4-gants", "gants"), sansSockets("b4-torse", "torse"), sansSockets("b4-jambes", "jambes"), sansSockets("b4-marque", "marque"),
  ];
  // FR : cible 77 : sans bonus, b4-a (28) atteint 68 (manque 9) et bat b4-b (67, manque 10) ; avec « tout », b4-b gagne +2 arme (77, manque 0) et b4-a, masterworké, ne reçoit rien (76, manque 1). / EN: target 77: without bonus b4-a (28) reaches 68 (manque 9) and beats b4-b (67, manque 10); with "tout", b4-b gains +2 arme (77, manque 0) while b4-a, masterworked, gets nothing (76, manque 1).
  const mk = (masterwork: "aucun" | "tout") => optimiser(db, piecesB4, { mode: "valeurs", classe: "titan", prismatique: false, masterwork, exotique: { genre: "outil" }, objectifs: { arme: 77 }, priorites: [...ORDRE_STATS], delaiMs: 60000 }, null);
  const casqueDe = (r: { solutions: SolutionFusionnee[] }) => r.solutions[0]?.pieces.find((p) => p.piece.slot === "casque")?.piece.itemInstanceId;
  const rAucun = mk("aucun"), rTout = mk("tout");
  ok("B4 : le bonus change le choix retenu : SANS masterwork le casque b4-a est premier (manque 9 < 10) ; AVEC « tout » c'est b4-b (bonus +2 arme → 77, manque 0) — b4-a, masterworké, ne reçoit aucun bonus (76, manque 1)",
    casqueDe(rAucun) === "b4-a" && rAucun.solutions[0].manque === 9 && casqueDe(rTout) === "b4-b" && rTout.solutions[0].manque === 0,
    { sans: [casqueDe(rAucun), rAucun.solutions[0]?.manque, rAucun.solutions[0]?.totaux.arme], avec: [casqueDe(rTout), rTout.solutions[0]?.manque, rTout.solutions[0]?.totaux.arme] });
}

// ---------- C. exotique ----------
{
  const base: ReglagesOptimiseur = { mode: "valeurs", classe: "titan", prismatique: true, masterwork: "aucun", exotique: { genre: "monBuild" }, objectifs: { arme: 50 }, priorites: [...ORDRE_STATS], delaiMs: 60000 };
  const r1 = optimiser(db, setActual("c"), { ...base }, null);
  const r2 = optimiser(db, setActual("c"), { ...base, mode: "minimums" }, null);
  ok("C5 : « monBuild » avec exotiqueDuBuild = null → exotiqueIntrouvable, aucune solution, dans LES DEUX modes",
    r1.exotiqueIntrouvable === true && r1.solutions.length === 0 && r1.ecartees.length === 0 && r1.exact === true
    && r2.exotiqueIntrouvable === true && r2.solutions.length === 0, { r1, r2: { introuvable: r2.exotiqueIntrouvable, n: r2.solutions.length } });
  const c6a = optimiser(db, piecesO3, { ...base, exotique: { genre: "precis", itemInstanceId: "id-absent" } }, null);
  const c6b = optimiser(db, piecesO3, { ...base, exotique: { genre: "precis", itemInstanceId: "o3-casque" } }, null);   // pas exotique
  const chasseurExo = [pieceActual("x-exo", "torse", { isExotic: true, rarete: "Exotique", classeRequise: "chasseur" })];
  const c6c = optimiser(db, chasseurExo, { ...base, exotique: { genre: "precis", itemInstanceId: "x-exo" } }, null);   // autre classe
  ok("C6 : « precis » sur un id absent, une pièce non exotique, ou une pièce d'une autre classe → exotiqueIntrouvable",
    c6a.exotiqueIntrouvable === true && c6b.exotiqueIntrouvable === true && c6c.exotiqueIntrouvable === true);
  const c7 = optimiser(db, piecesO6, { ...base, prismatique: false, exotique: { genre: "precis", itemInstanceId: "o6-marque-exo" } }, null);
  ok("C7 : « precis » sur un objet de classe exotique SANS doctrine prismatique → exotiqueIntrouvable (il serait écarté)",
    c7.exotiqueIntrouvable === true && c7.solutions.length === 0);
  const r8v = optimiser(db, piecesO4, { mode: "valeurs", classe: "titan", prismatique: true, masterwork: "aucun", exotique: { genre: "aucune" }, objectifs: { arme: 120 }, priorites: [...ORDRE_STATS], delaiMs: 60000 }, null);
  ok("C8 : « aucune » en mode valeurs → aucune solution ne contient d'exotique (libelleExotique null)",
    r8v.solutions.length > 0 && r8v.solutions.every((s) => s.pieces.every((p) => !p.piece.isExotic) && s.libelleExotique === null));
  const gearO9 = entreesO9.pieces.map(gearDepuisEntree);
  const r8m = optimiser(db, gearO9, { mode: "minimums", classe: "chasseur", prismatique: true, masterwork: "aucun", exotique: { genre: "aucune" }, objectifs: {}, priorites: [...ORDRE_STATS] }, null);
  ok("C8 : « aucune » en mode minimums → un seul groupe, exotiqueId null (libelleExotique null sur toutes les solutions)",
    r8m.solutions.length > 0 && r8m.solutions.every((s) => s.libelleExotique === null && s.pieces.every((p) => !p.piece.isExotic)), r8m.solutions.map((s) => s.libelleExotique));
}

// ---------- D. mode minimums ----------
{
  const gear = entreesO7.pieces.map(gearDepuisEntree);
  const r = optimiser(db, gear, { mode: "minimums", classe: "chasseur", prismatique: true, masterwork: "aucun", exotique: { genre: "aucune" }, objectifs: { super: 30 }, priorites: ["super", ...ORDRE_STATS.filter((s) => s !== "super")] }, null);
  ok("D9 : mode minimums → aucune `option` sur les pièces, origine « minimums », exact = true",
    r.exact === true && r.solutions.every((s) => s.origine === "minimums" && s.pieces.every((p) => p.option === undefined)));
  // D10 : totaux et manque calculés à la main sur O7 (set fort : super 60 ×5, autres 10 ; minimum super 30).
  const s0 = r.solutions[0];
  const attenduTotaux: Record<string, number> = { sante: 50, melee: 50, grenade: 50, super: 300, classe: 50, arme: 50 };
  ok("D10 : totaux = somme des stats lues des 5 pièces ; manque = somme sur les stats à minimum > 0 de max(0, min − total) (ici super 60×5=300 ≥ 30 → manque 0)",
    s0 && egal(s0.totaux, attenduTotaux) && s0.manque === 0, { totaux: s0?.totaux, manque: s0?.manque, attendu: attenduTotaux });
  const rInat = optimiser(db, gear, { mode: "minimums", classe: "chasseur", prismatique: true, masterwork: "aucun", exotique: { genre: "aucune" }, objectifs: { super: 400 }, priorites: [...ORDRE_STATS] }, null);
  ok("D10 : minimum inatteignable (super 400 > 300) → manque = 100",
    rInat.solutions[0] && rInat.solutions[0].manque === 100 && rInat.exact === true, rInat.solutions[0]?.manque);
  // D11 : ordre groupes puis ensembles + libelleExotique (O9 : 2 exotiques → 2 groupes).
  const gear9 = entreesO9.pieces.map(gearDepuisEntree);
  const r9 = optimiser(db, gear9, { mode: "minimums", classe: "chasseur", prismatique: true, masterwork: "aucun", exotique: { genre: "outil" }, objectifs: {}, priorites: [...ORDRE_STATS] }, null);
  const direct9 = optimiserBuild(entreesO9);
  ok("D11 : ordre des solutions = groupes puis ensembles de optimiserBuild ; libelleExotique = nomExotique du groupe",
    r9.solutions.length === direct9.groupes.reduce((n, g) => n + g.sets.length, 0)
    && r9.solutions.every((s, i) => s.libelleExotique === (direct9.groupes.flatMap((g) => g.sets.map(() => g.nomExotique ?? null))[i] ?? null)),
    { fusion: r9.solutions.map((s) => s.libelleExotique), direct: direct9.groupes.map((g) => [g.exotiqueId, g.nomExotique, g.sets.length]) });
  // D12 : sans doctrine prismatique, l'objet de classe exotique part dans ecartees avec la raison exacte et est absent des solutions.
  const piecesD12 = [
    ...setBuild("d12-leg", () => ({ sante: 10, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 })).map((e) => gearDepuisEntree(e)),
    pieceActual("d12-marque-exo", "marque", { isExotic: true, rarete: "Exotique", classeRequise: "chasseur", stats: stats({}) }),
  ];
  const rSans = optimiser(db, piecesD12, { mode: "minimums", classe: "chasseur", prismatique: false, masterwork: "aucun", exotique: { genre: "outil" }, objectifs: {}, priorites: [...ORDRE_STATS] }, null);
  const rAvec = optimiser(db, piecesD12, { mode: "minimums", classe: "chasseur", prismatique: true, masterwork: "aucun", exotique: { genre: "outil" }, objectifs: {}, priorites: [...ORDRE_STATS] }, null);
  ok("D12 : sans doctrine prismatique → l'objet de classe exotique est dans ecartees (raison exacte) et absent des solutions ; avec → il peut être retenu (groupe exotique)",
    rSans.ecartees.some((e) => e.piece.itemInstanceId === "d12-marque-exo" && e.raison === "objet de classe exotique : exige une doctrine prismatique équipée")
    && rSans.solutions.every((s) => s.pieces.every((p) => p.piece.itemInstanceId !== "d12-marque-exo"))
    && rAvec.solutions.some((s) => s.pieces.some((p) => p.piece.itemInstanceId === "d12-marque-exo")),
    { ecartees: rSans.ecartees.map((e) => [e.piece.itemInstanceId, e.raison]), avec: rAvec.solutions.map((s) => s.libelleExotique) });
  // D13 : « Énergie libre » jamais transmise en mode valeurs.
  const piecesD13 = setActual("d13");
  const pD13: ParametresOptimisation = { classe: "titan", prismatique: false, cibles: { arme: 50 }, delaiMs: 60000 };
  const sansEnergie = optimiserArmures(db, piecesD13, pD13);
  const avecEnergie = optimiserArmures(db, piecesD13, { ...pD13, energieLibre: 10 });
  const fusionD13 = optimiser(db, piecesD13, { mode: "valeurs", classe: "titan", prismatique: false, masterwork: "aucun", exotique: { genre: "outil" }, objectifs: { arme: 50 }, priorites: [...ORDRE_STATS], delaiMs: 60000 }, null);
  ok("D13 : `optimiser` n'envoie jamais energieLibre (résultat = appel SANS energieLibre, et DIFFÈRENT d'un appel avec energieLibre=10 si celui-ci change le résultat)",
    memesSolutionsValeurs(fusionD13.solutions, sansEnergie.solutions) && (JSON.stringify(sansEnergie.solutions) !== JSON.stringify(avecEnergie.solutions) || memesSolutionsValeurs(fusionD13.solutions, avecEnergie.solutions)),
    { identiqueSans: memesSolutionsValeurs(fusionD13.solutions, sansEnergie.solutions), energieChange: JSON.stringify(sansEnergie.solutions) !== JSON.stringify(avecEnergie.solutions) });
}

// ---------- E. pureté ----------
{
  const piecesE = setActual("e1");
  const reglagesE: ReglagesOptimiseur = { mode: "valeurs", classe: "titan", prismatique: false, masterwork: "tout", exotique: { genre: "outil" }, objectifs: { arme: 60 }, priorites: [...ORDRE_STATS], delaiMs: 60000 };
  const copiePieces = JSON.parse(JSON.stringify(piecesE));
  const copieReglages = JSON.parse(JSON.stringify(reglagesE));
  const r1 = optimiser(db, piecesE, reglagesE, null);
  ok("E : `optimiser()` ne modifie ni `pieces` ni `reglages` (copies profondes comparées après l'appel)",
    JSON.stringify(piecesE) === JSON.stringify(copiePieces) && JSON.stringify(reglagesE) === JSON.stringify(copieReglages));
  const r2 = optimiser(db, piecesE, reglagesE, null);
  ok("E : deux appels identiques rendent le même résultat (JSON.stringify égal)", JSON.stringify(r1) === JSON.stringify(r2));
}

// ---------- F. garde-fou C2-9b2 : l'appel fait par l'écran = optimiserBuild avec les six priorités ----------
{
  // ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b2) - cas à la main : deux sets légendaires + une pièce masterworkée.
  const entreesF = entreeBuild({
    pieces: [
      ...setBuild("f-leg", () => ({ sante: 20, melee: 10, grenade: 10, super: 10, classe: 10, arme: 10 })),
      ...setBuild("f-fort", () => ({ sante: 10, melee: 10, grenade: 30, super: 10, classe: 10, arme: 10 })),
      pieceLeg("f-mw-gants", "gants", { sante: 10, melee: 10, grenade: 25, super: 10, classe: 10, arme: 10 }, { estMasterwork: true }),
    ],
    minimums: { sante: 50, grenade: 30 },
    modeExotique: "aucun",
    masterwork: "tout",
  });
  const ordre: StatKey[] = ["grenade", "sante"];
  const prioritesMoteur = prioritesPourMoteur(ordre);
  ok("F (C2-9b2) : `prioritesPourMoteur(ordre partiel)` = ordre puis les autres stats dans l'ordre d'ORDRE_STATS : 6 éléments, sans doublon",
    prioritesMoteur.length === 6 && new Set(prioritesMoteur).size === 6 && prioritesMoteur[0] === "grenade" && prioritesMoteur[1] === "sante"
    && prioritesMoteur.slice(2).every((k) => !ordre.includes(k)) && prioritesMoteur.slice(2).every((k, i, t) => i === 0 || ORDRE_STATS.indexOf(t[i - 1]) < ORDRE_STATS.indexOf(k)));
  const gearF = entreesF.pieces.map(gearDepuisEntree);
  // FR : l'appel fait par l'écran (OptimiseurArmures, mode « minimums ») : `optimiser` avec `priorites: prioritesPourMoteur(ordre)`. / EN: the call made by the screen.
  const ecran = optimiser(db, gearF, { mode: "minimums", classe: "chasseur", prismatique: true, masterwork: "tout", exotique: { genre: "aucune" }, objectifs: entreesF.minimums, priorites: prioritesMoteur }, null);
  const directF = optimiserBuild({ ...entreesF, priorites: prioritesMoteur });
  const idsEcran = ecran.solutions.flatMap((s) => s.pieces.map((p) => pieceVersEntree(p.piece).id));
  const idsDirectF = directF.groupes.flatMap((g) => g.sets.flatMap((s) => s.pieces));
  ok("F (C2-9b2) : l'appel de l'écran (`optimiser`, mode « minimums », `prioritesPourMoteur(ordre)`) rend les MÊMES ensembles, dans le même ordre, que `optimiserBuild` appelé avec ces six priorités",
    ecran.solutions.length > 0 && JSON.stringify(idsEcran) === JSON.stringify(idsDirectF), { ecran: idsEcran, direct: idsDirectF });
  // FR : totaux = stats lues + bonus masterwork supposé, vérifiés à la main sur la première solution (masterwork « tout », dont une pièce masterworkée qui ne reçoit aucun bonus). / EN: totals = read stats + assumed masterwork bonus, hand-checked on the first solution.
  const s0 = ecran.solutions[0];
  const attendu: Record<string, number> = { sante: 0, melee: 0, grenade: 0, super: 0, classe: 0, arme: 0 };
  for (const { piece, masterworkSuppose } of s0.pieces) {
    const e = pieceVersEntree(piece);
    for (const k of ORDRE_STATS) attendu[k] += e.stats[k] ?? 0;
    if (masterworkSuppose) { const b = bonusMasterworkHypothetique("tout", e); for (const k of ORDRE_STATS) attendu[k] += b[k] ?? 0; }
  }
  const toutesPieces = ecran.solutions.flatMap((s) => s.pieces);
  ok("F (C2-9b2) : totaux d'une solution = stats lues + bonus masterwork supposé (cas à la main ; toute pièce masterworkée a masterworkSuppose=false, et au moins une pièce non masterworkée a le bonus)",
    egal(s0.totaux, attendu)
    && toutesPieces.filter((p) => pieceVersEntree(p.piece).estMasterwork === true).every((p) => p.masterworkSuppose === false)
    && toutesPieces.some((p) => p.masterworkSuppose === true),
    { totaux: s0.totaux, attendu });
}

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
