// FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9a) - OPTIMISEUR FUSIONNÉ, MOTEUR : module PUR (sans React) qui appelle les DEUX moteurs existants SANS les réécrire : mode « valeurs » → `optimiserArmures` (Forge, avec réglages de mods), mode « minimums » → `optimiserBuild` (build, stats lues seules). Aucun écran ne change (l'écran viendra en C2-9b). / EN: ⚠️ ADDED - MERGED OPTIMIZER, ENGINE: pure module (no React) calling the TWO existing engines WITHOUT rewriting them: "valeurs" mode → `optimiserArmures` (Forge, with mod settings), "minimums" mode → `optimiserBuild` (build, read stats only). No screen changes (the screen comes in C2-9b).
import type { Database } from "sql.js";
import { bonusMasterworkHypothetique, optimiserBuild, pieceVersEntree, SLOTS_ARMURE, type EntreePiece, type ModeExotique, type ModeMasterwork } from "../../data/buildOptimizer";
import { optimiserArmures, type OptionPiece, type PieceEcartee } from "./optimiseurPieces";
import { ORDRE_STATS } from "../../data/libellesUI";
import type { GearPiece, StatKey } from "../../types/build";

/** FR : les deux modes de l'optimiseur fusionné. / EN: the two modes of the merged optimizer. */
export type ModeOptimiseur = "valeurs" | "minimums";

/** FR : le choix d'exotique de l'écran : « Au choix de l'outil », « Celle de Mon Build », « Un précis… », ou « Aucune ». / EN: the exotic choice: "tool's choice", "My Build's", "A specific…", or "None". */
export type ChoixExotique = { genre: "outil" } | { genre: "monBuild" } | { genre: "precis"; itemInstanceId: string } | { genre: "aucune" };

/** FR : les réglages de l'optimiseur fusionné (spec §2.9 + précisions du 28/12/2026). / EN: the merged optimizer's settings (spec §2.9 + 2026-12-28 clarifications). */
export interface ReglagesOptimiseur {
  mode: ModeOptimiseur;
  classe: "titan" | "chasseur" | "arcaniste";
  prismatique: boolean;
  masterwork: ModeMasterwork;
  exotique: ChoixExotique;
  /** FR : valeurs visées (mode « valeurs ») ou minimums (mode « minimums »). / EN: target values ("valeurs" mode) or minimums ("minimums" mode). */
  objectifs: Partial<Record<StatKey, number>>;
  /** FR : ordre de priorité des stats (mode « minimums » seulement). / EN: stat priority order ("minimums" mode only). */
  priorites: StatKey[];
  /** FR : budget de temps (ms), mode « valeurs » seulement, transmis à `optimiserArmures`. / EN: time budget (ms), "valeurs" mode only, forwarded to `optimiserArmures`. */
  delaiMs?: number;
}

/** FR : UNE solution fusionnée. / EN: ONE merged solution. */
export interface SolutionFusionnee {
  /** FR : les 5 pièces ; `option` présente en mode « valeurs » seulement (aucun réglage de mods en mode « minimums »). / EN: the 5 pieces; `option` only in "valeurs" mode (no mod settings in "minimums" mode). */
  pieces: Array<{ piece: GearPiece; option?: OptionPiece; masterworkSuppose?: boolean }>;
  /** FR : totaux de la solution (mode « valeurs » : déjà avec le bonus masterwork ; mode « minimums » : stats lues + bonus masterwork supposé). / EN: solution totals ("valeurs": already with the masterwork bonus; "minimums": read stats + assumed masterwork bonus). */
  totaux: Record<StatKey, number>;
  /** FR : somme des écarts aux objectifs (points). / EN: sum of shortfalls to the objectives (points). */
  manque: number;
  /** FR : nom de l'exotique de la solution, ou null. / EN: the solution's exotic name, or null. */
  libelleExotique: string | null;
  origine: "valeurs" | "minimums";
}

export interface ResultatFusionne {
  solutions: SolutionFusionnee[];
  exact: boolean;
  ecartees: PieceEcartee[];
  /** FR : présent quand l'exotique visé (« Celle de Mon Build » / « Un précis… ») n'est pas une armure exotique utilisable de la classe choisie : aucun calcul n'est lancé. / EN: present when the targeted exotic ("My Build's" / "A specific…") is not a usable exotic armor of the chosen class: no computation is run. */
  exotiqueIntrouvable?: true;
}

/** FR : la raison d'écart des objets de classe exotique sans doctrine prismatique (texte exact de `candidatsDepuisPieces`). / EN: the drop reason for class-exotic items without a Prismatic doctrine (exact text from `candidatsDepuisPieces`). */
const RAISON_EXOTIQUE_CLASSE = "objet de classe exotique : exige une doctrine prismatique équipée";

/** FR : `true` si le bonus masterwork hypothétique de cette pièce a au moins une stat. / EN: `true` if this piece's hypothetical masterwork bonus has at least one stat. */
function masterworkSuppose(mode: ModeMasterwork, piece: GearPiece): boolean {
  return Object.keys(bonusMasterworkHypothetique(mode, pieceVersEntree(piece))).length > 0;
}

interface ExotiqueResolu { id: string | null; piece: GearPiece | null }

/** FR : résout le choix d'exotique en id de pièce (ou null pour « outil »/« aucune ») ; `introuvable` quand « monBuild »/« precis » vise une pièce qui n'est pas une armure exotique utilisable de la classe choisie (y compris un objet de classe exotique sans doctrine prismatique : il serait écarté). / EN: resolves the exotic choice to a piece id (or null for "outil"/"aucune"); `introuvable` when "monBuild"/"precis" targets something that is not a usable exotic armor of the chosen class (including a class-exotic item without a Prismatic doctrine: it would be dropped). */
function resoudreExotique(pieces: readonly GearPiece[], r: ReglagesOptimiseur, exotiqueDuBuild: string | null): { exo: ExotiqueResolu; introuvable: boolean } {
  if (r.exotique.genre === "outil" || r.exotique.genre === "aucune") return { exo: { id: null, piece: null }, introuvable: false };
  const id = r.exotique.genre === "monBuild" ? exotiqueDuBuild : r.exotique.itemInstanceId;
  const piece = (id ? pieces.find((p) => p.itemInstanceId === id) : undefined) ?? null;
  const utilisable = !!piece
    && piece.isExotic === true
    && (SLOTS_ARMURE as readonly string[]).includes(piece.slot)
    && piece.classeRequise === r.classe
    && (r.prismatique || piece.slot !== "marque");   // FR : cas limite — objet de classe exotique sans doctrine prismatique = introuvable. / EN: edge case — class-exotic item without Prismatic doctrine = unfindable.
  if (!utilisable) return { exo: { id: null, piece: null }, introuvable: true };
  return { exo: { id: id as string, piece }, introuvable: false };
}

/** FR : mode « Viser des valeurs » → `optimiserArmures` (jamais d'`energieLibre`, exotique traduit en `exclues`/`verrous` exactement comme `OptimiseurArmures.tsx`). / EN: "valeurs" mode → `optimiserArmures` (never `energieLibre`; the exotic choice translated to `exclues`/`verrous` exactly like `OptimiseurArmures.tsx`). */
function modeValeurs(db: Database, pieces: readonly GearPiece[], r: ReglagesOptimiseur, exo: ExotiqueResolu): ResultatFusionne {
  // FR : « Aucune » = les itemInstanceId de TOUTES les pièces exotiques passées dans `exclues` (identique à `OptimiseurArmures.tsx` l. 88). / EN: "None" = the itemInstanceIds of ALL exotic pieces passed in `exclues` (identical to `OptimiseurArmures.tsx`).
  const exclues = r.exotique.genre === "aucune"
    ? pieces.filter((p) => p.isExotic && p.itemInstanceId).map((p) => p.itemInstanceId as string)
    : undefined;
  const verrous = exo.piece ? { [exo.piece.slot]: exo.piece.itemInstanceId as string } : undefined;
  const res = optimiserArmures(db, pieces, {
    classe: r.classe,
    prismatique: r.prismatique,
    cibles: r.objectifs,
    masterwork: r.masterwork,
    exclues,
    verrous,
    ...(r.delaiMs !== undefined ? { delaiMs: r.delaiMs } : {}),
  });
  const solutions: SolutionFusionnee[] = res.solutions.map((s) => ({
    pieces: s.pieces.map(({ piece, option }) => ({ piece, option, masterworkSuppose: masterworkSuppose(r.masterwork, piece) })),
    totaux: { ...s.totaux },
    manque: s.manque,
    libelleExotique: s.pieces.find((p) => p.piece.isExotic)?.piece.nom ?? null,
    origine: "valeurs",
  }));
  return { solutions, exact: res.exact, ecartees: res.ecartees };
}

/** FR : mode « Atteindre des minimums » → `optimiserBuild` INCHANGÉ ; sans doctrine prismatique, les objets de classe exotiques sont retirés d'abord et rendus dans `ecartees` avec la raison exacte. / EN: "minimums" mode → `optimiserBuild` UNCHANGED; without a Prismatic doctrine, class-exotic items are removed first and returned in `ecartees` with the exact reason. */
function modeMinimums(pieces: readonly GearPiece[], r: ReglagesOptimiseur, exo: ExotiqueResolu): ResultatFusionne {
  let ecartees: PieceEcartee[] = [];
  let gardees = pieces;
  if (!r.prismatique) {
    const retires = pieces.filter((p) => p.slot === "marque" && p.isExotic);
    if (retires.length > 0) {
      ecartees = retires.map((piece) => ({ piece, raison: RAISON_EXOTIQUE_CLASSE }));
      gardees = pieces.filter((p) => !(p.slot === "marque" && p.isExotic));
    }
  }
  const modeExotique: ModeExotique = r.exotique.genre === "outil" ? "tous" : r.exotique.genre === "aucune" ? "aucun" : "fixe";
  const entrees: EntreePiece[] = gardees.map(pieceVersEntree);
  const res = optimiserBuild({
    pieces: entrees,
    classe: r.classe,
    minimums: r.objectifs,
    priorites: r.priorites,
    modeExotique,
    exotiqueFixe: exo.id ?? undefined,
    masterwork: r.masterwork,
  });
  const parId = new Map(gardees.map((p) => [pieceVersEntree(p).id, p]));
  const solutions: SolutionFusionnee[] = [];
  for (const groupe of res.groupes) {
    for (const set of groupe.sets) {
      const pcs = set.pieces.map((id) => {
        const piece = parId.get(id) as GearPiece;
        return { piece, masterworkSuppose: masterworkSuppose(r.masterwork, piece) };
      });
      // FR : totaux = somme des stats LUES des 5 pièces + bonus masterwork supposé de chacune. / EN: totals = sum of the 5 pieces' READ stats + each one's assumed masterwork bonus.
      const totaux: Record<StatKey, number> = { sante: 0, melee: 0, grenade: 0, super: 0, classe: 0, arme: 0 };
      for (const { piece, masterworkSuppose: suppose } of pcs) {
        for (const k of ORDRE_STATS) totaux[k] += piece.stats?.[k] ?? 0;
        if (suppose) {
          const bonus = bonusMasterworkHypothetique(r.masterwork, pieceVersEntree(piece));
          for (const k of ORDRE_STATS) totaux[k] += bonus[k] ?? 0;
        }
      }
      let manque = 0;
      for (const k of ORDRE_STATS) {
        const m = r.objectifs[k];
        if (m !== undefined && m > 0) manque += Math.max(0, m - totaux[k]);
      }
      solutions.push({ pieces: pcs, totaux, manque, libelleExotique: groupe.nomExotique ?? null, origine: "minimums" });
    }
  }
  return { solutions, exact: true, ecartees };
}

/** FR : point d'entrée unique du moteur fusionné : résout l'exotique, puis appelle le bon moteur. Aucun état global. / EN: single entry point of the merged engine: resolves the exotic, then calls the right engine. No global state. */
export function optimiser(db: Database, pieces: readonly GearPiece[], r: ReglagesOptimiseur, exotiqueDuBuild: string | null): ResultatFusionne {
  const { exo, introuvable } = resoudreExotique(pieces, r, exotiqueDuBuild);
  if (introuvable) return { solutions: [], exact: true, ecartees: [], exotiqueIntrouvable: true };
  return r.mode === "valeurs" ? modeValeurs(db, pieces, r, exo) : modeMinimums(pieces, r, exo);
}
