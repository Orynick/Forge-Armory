// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, LOT 2 de la spec « armes : statistiques, recherche par perks, Clarity ») - CALCUL PUR des statistiques d'une arme à partir des perks (méthode éprouvée par DIM) : somme des `investmentStats` de l'ARME (base, champ `investmentStats` de sa définition) + des PLUGS insérés actifs, SANS les bonus conditionnels (`isConditionallyActive`, ex. Frénésie), puis conversion en valeur affichée par l'interpolation du groupe de stats de l'arme (`DestinyStatGroupDefinition.scaledStats[].displayInterpolation`, interpolation linéaire par morceaux, arrondi au entier le plus proche comme Bungie). CONTRÔLE DE VÉRITÉ : pour un exemplaire possédé, le calcul du roll RÉEL est comparé aux vraies stats du jeu (composant 304, `statsJeuArme`) ; écart → repère « ≈ ». La simulation ne change que les barres : delta = calculé(simulé) − calculé(roll réel), appliqué aux valeurs réelles affichées. AUCUN effet sur le score, AUCUN nouveau champ persisté (Article X). Fonctions PURES.
// EN: ADDED - pure weapon-stat calculation from perks (DIM method): sum of the weapon's base `investmentStats` + active plugs' `investmentStats` (conditional bonuses excluded), then the stat group's interpolation to display values. Truth check against the game's real stats (component 304). No effect on the score, nothing persisted.
import type { Database } from "sql.js";
import type { GearPiece } from "../../types/build";
import type { DestinyItemDefinition, DestinyStatDefinition, DestinyStatGroupDefinition } from "../../types/manifest";
import { obtenirDefinition } from "../manifest/download";
import type { SimulationArme } from "./simulation";

/** FR : un point d'interpolation : `value` = investissement (couche cachée), `weight` = valeur affichée (couche présentation). / EN: one interpolation point. */
export interface PointInterpolation { value: number; weight: number }

/**
 * FR : interpolation linéaire par morceaux d'une stat du groupe de stats (méthode DIM) : entre deux points, droite ; hors des bornes, on sature au premier/dernier poids. Renvoie la valeur BRUTE (non arrondie). / EN: piecewise linear interpolation (DIM method); saturates at the ends.
 */
export function interpolerAffichage(points: PointInterpolation[] | undefined, investissement: number): number {
  const pts = (points ?? []).filter((p) => typeof p?.value === "number" && typeof p?.weight === "number").sort((a, b) => a.value - b.value);
  if (pts.length === 0) return investissement;
  if (investissement <= pts[0].value) return pts[0].weight;
  const dernier = pts[pts.length - 1];
  if (investissement >= dernier.value) return dernier.weight;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (investissement <= b.value) {
      if (b.value === a.value) return b.weight;
      return a.weight + ((b.weight - a.weight) * (investissement - a.value)) / (b.value - a.value);
    }
  }
  return dernier.weight;
}

/** FR : groupe de stats de l'arme (via `stats.statGroupHash`), ou undefined. / EN: the weapon's stat group, or undefined. */
export function groupeStatsArme(db: Database, itemHash: number): DestinyStatGroupDefinition | undefined {
  const def = obtenirDefinition<DestinyItemDefinition>(db, "DestinyInventoryItemDefinition", itemHash);
  if (!def?.stats?.statGroupHash) return undefined;
  return obtenirDefinition<DestinyStatGroupDefinition>(db, "DestinyStatGroupDefinition", def.stats.statGroupHash);
}

/** FR : nom FR d'une stat (Manifest), repli lisible. / EN: stat name (Manifest), readable fallback. */
export function nomStatArme(db: Database | null, statHash: number): string {
  const nom = db ? obtenirDefinition<DestinyStatDefinition>(db, "DestinyStatDefinition", statHash)?.displayProperties?.name : undefined;
  return nom ?? `Statistique ${statHash}`;
}

/**
 * FR : les `investmentStats` d'un plug, SANS les bonus conditionnels (`isConditionallyActive: true`, ex. Frénésie). / EN: a plug's `investmentStats`, conditional bonuses excluded.
 */
export function investissementPlug(db: Database, plugHash: number): Record<number, number> {
  const def = obtenirDefinition<DestinyItemDefinition>(db, "DestinyInventoryItemDefinition", plugHash);
  const sortie: Record<number, number> = {};
  for (const s of def?.investmentStats ?? []) {
    if (s.isConditionallyActive) continue;
    if (typeof s.value !== "number" || !Number.isFinite(s.value)) continue;
    sortie[s.statTypeHash] = (sortie[s.statTypeHash] ?? 0) + s.value;
  }
  return sortie;
}

export interface StatsArmeCalculees {
  /** FR : investissement total par statHash (base arme + plugs actifs, non conditionnels). / EN: total investment per statHash. */
  investissement: Record<number, number>;
  /** FR : valeur AFFICHÉE par statHash (interpolation du groupe, arrondie au entier le plus proche). / EN: displayed value per statHash (interpolated, rounded). */
  affichees: Record<number, number>;
}

/**
 * FR : calcule les stats d'une arme : investissement = `investmentStats` de la DÉFINITION de l'arme (base) + ceux de chaque plug actif (non conditionnels) ; affichée = interpolation du groupe de stats (`scaledStats`), arrondi entier (Bungie arrondit au plus proche). Sans groupe : la valeur d'investissement est affichée telle quelle.
 * ⚠️ RÈGLE MÉTIER (rappel utilisateur 02/12/2026, consignée dans la spec §8) : **les statistiques d'une ARME ne se modifient QUE par les perks, les mods et la pièce maîtresse** (leurs `investmentStats`) — JAMAIS par des « + » / « − » directs (contrairement aux mods d'armure sur les six stats d'armure). Aucun champ de saisie +/- n'existe sur le bloc stats d'une arme (testé : le rendu ne contient ni `<input>` ni `<button>`).
 * / EN: computes a weapon's stats from its definition's base `investmentStats` plus the active plugs'. BUSINESS RULE (user reminder 02/12/2026, recorded in spec §8): a WEAPON's stats change ONLY through perks, mods and the masterwork (their `investmentStats`) — NEVER through direct +/- (unlike armor mods on the six armor stats).
 */
export function calculerStatsArme(db: Database, itemHash: number, plugHashes: number[]): StatsArmeCalculees {
  const def = obtenirDefinition<DestinyItemDefinition>(db, "DestinyInventoryItemDefinition", itemHash);
  const groupe = groupeStatsArme(db, itemHash);
  const scaled = new Map<number, { displayAsNumeric?: boolean; maximumValue?: number; displayInterpolation?: PointInterpolation[] }>(
    (groupe?.scaledStats ?? []).filter((s) => typeof s?.statHash === "number").map((s) => [s.statHash, s])
  );
  const investissement: Record<number, number> = {};
  const ajoute = (stats: Array<{ statTypeHash: number; value: number; isConditionallyActive?: boolean }> | undefined) => {
    for (const s of stats ?? []) {
      if (s.isConditionallyActive) continue;
      if (typeof s.value !== "number" || !Number.isFinite(s.value)) continue;
      investissement[s.statTypeHash] = (investissement[s.statTypeHash] ?? 0) + s.value;
    }
  };
  ajoute(def?.investmentStats);
  // FR : chaque plug actif contribue par ses `investmentStats` NON conditionnels (filtrage fait dans `investissementPlug`).
  for (const h of plugHashes) {
    for (const [statHash, valeur] of Object.entries(investissementPlug(db, h))) investissement[Number(statHash)] = (investissement[Number(statHash)] ?? 0) + valeur;
  }
  const affichees: Record<number, number> = {};
  for (const [cle, v] of Object.entries(investissement)) {
    const h = Number(cle);
    const entree = scaled.get(h);
    const brut = entree?.displayInterpolation && entree.displayInterpolation.length > 0 ? interpolerAffichage(entree.displayInterpolation, v) : v;
    affichees[h] = Math.round(brut);
  }
  return { investissement, affichees };
}

/**
 * FR : les plugs EFFECTIFS d'une arme : ceux de ses colonnes (`perksParColonne`) ; avec une simulation, le `effectif` de chaque colonne simulée remplace le hash réel. / EN: the effective plugs of a weapon (simulated columns replaced by their `effectif`).
 */
export function plugsEffectifsArme(piece: GearPiece, simulation?: SimulationArme): number[] {
  const parColonne = new Map<number, number>((piece.perksParColonne ?? []).map((p) => [p.socketIndex, p.hash]));
  if (simulation) for (const [idx, choix] of Object.entries(simulation)) parColonne.set(Number(idx), choix.effectif);
  return [...parColonne.values()];
}

export interface ComparaisonStatsArme {
  /** FR : vrai si le composant 304 donnait des stats pour cet exemplaire. / EN: whether the game (component 304) gave stats. */
  aDesDonneesJeu: boolean;
  /** FR : vrai si pour CHAQUE stat où le jeu a donné une valeur, le calcul du roll réel est identique. / EN: whether the real-roll calculation matches the game on every stat the game gave. */
  conformeAuJeu: boolean;
  /** FR : statHash → vrai quand le jeu a une valeur et que le calcul du roll réel diffère (repère « ≈ »). / EN: statHash → mismatch flag. */
  approximatifs: Record<number, boolean>;
  /** FR : valeur affichée calculée pour le roll RÉEL. / EN: calculated display values, real roll. */
  calculeReel: Record<number, number>;
  /** FR : statHash → écart affiché (simulé − réel) ; présent seulement quand une simulation est active. / EN: per-stat display delta; only when a simulation is active. */
  delta?: Record<number, number>;
}

/**
 * FR : compare le calcul de l'appli aux vraies stats du jeu et calcule le delta d'une simulation. RÈGLES : (1) sans simulation, pas de `delta` ; (2) le delta se calcule TOUJOURS sur les valeurs calculées (simulé − roll réel calculé), puis s'applique aux valeurs RÉELLES affichées (même en cas d'écart « ≈ ») ; (3) les bonus conditionnels ne comptent jamais. / EN: compares the app's calculation with the game's real stats and computes a simulation's delta.
 */
export function comparerStatsArme(db: Database, piece: GearPiece, simulation?: SimulationArme): ComparaisonStatsArme {
  const simActive = !!simulation && Object.keys(simulation).length > 0;
  const calculeReel = calculerStatsArme(db, piece.itemHash, plugsEffectifsArme(piece)).affichees;
  const reel = piece.statsJeuArme ?? {};
  const aDesDonneesJeu = !!piece.statsJeuArme;
  const approximatifs: Record<number, boolean> = {};
  let conformeAuJeu = true;
  if (aDesDonneesJeu) {
    for (const [cle, valeurJeu] of Object.entries(reel)) {
      const h = Number(cle);
      const calcule = calculeReel[h];
      if (calcule === undefined || calcule !== valeurJeu) {
        approximatifs[h] = true;
        conformeAuJeu = false;
      }
    }
  }
  let delta: Record<number, number> | undefined;
  if (simActive) {
    const calculeSimule = calculerStatsArme(db, piece.itemHash, plugsEffectifsArme(piece, simulation)).affichees;
    delta = {};
    for (const h of new Set([...Object.keys(calculeReel), ...Object.keys(calculeSimule)].map(Number))) {
      delta[h] = (calculeSimule[h] ?? 0) - (calculeReel[h] ?? 0);
    }
  }
  return { aDesDonneesJeu, conformeAuJeu, approximatifs, calculeReel, ...(delta ? { delta } : {}) };
}

/**
 * FR : aperçu au survol d'une option de perk : écart d'AFFICHAGE apporté si on remplaçait le plug actuel de la colonne (`ancien`) par `nouveau` — calculé sur les valeurs interpolées, pas sur les investissements. / EN: hover preview: display delta from swapping a column's plug.
 */
export function apercuDeltaPlug(db: Database, itemHash: number, plugsActuels: number[], ancien: number | undefined, nouveau: number): Record<number, number> {
  const sansAncien = ancien === undefined ? plugsActuels : plugsActuels.filter((h) => h !== ancien);
  const reel = calculerStatsArme(db, itemHash, sansAncien.concat(ancien ?? [])).affichees;
  const avecNouveau = calculerStatsArme(db, itemHash, sansAncien.concat(nouveau)).affichees;
  const delta: Record<number, number> = {};
  for (const h of new Set([...Object.keys(reel), ...Object.keys(avecNouveau)].map(Number))) {
    delta[h] = (avecNouveau[h] ?? 0) - (reel[h] ?? 0);
  }
  return delta;
}
