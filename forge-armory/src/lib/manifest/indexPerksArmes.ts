// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, LOT 3 de la spec « armes : statistiques, recherche par perks, Clarity ») - INDEX « arme → perks possibles par colonne », pour la RECHERCHE PAR PERKS (Forge, vue Collection et vue Inventaire). Construit PAR MORCEAUX à partir de `obtenirOptionsToutesColonnes` (MÊME fonction que la popup « Détails », NON modifiée), SANS `inclureMasquees` : les colonnes cosmétiques/ornement ne sont JAMAIS prises en compte. Mis en cache par Manifest chargé. Une perk et sa version améliorée (même nom, autre hash) ont la même clé normalisée : elles comptent comme UNE perk et ne créent pas de doublon dans les suggestions. Recherche en « ET » (pas un XNOR : une arme qui n'a NI l'une NI l'autre ne sort pas) ; avec « colonnes différentes », chaque perk doit pouvoir être dans une colonne distincte (elles peuvent sortir ensemble sur un même exemplaire) — testé par backtracking (≤ 4 perks). Fonctions PURES (sauf la construction par morceaux, comme le catalogue des armes).
// EN: ADDED - index "weapon → possible perks per column" for perk search; built in chunks from the same function as the Details popup; cached per Manifest; AND logic with optional distinct-column matching; enhanced twins share one key.
import type { Database } from "sql.js";
import { obtenirOptionsToutesColonnes } from "./doctrine";
import { obtenirDefinition } from "./download";
import { normaliser } from "./search";
import type { DestinyItemDefinition } from "../../types/manifest";

/** FR : une arme de l'index : numéro de prise → clés (noms normalisés) des perks possibles dans cette colonne. / EN: one indexed weapon: socket index → normalized perk keys of that column. */
export interface EntreeIndexArme { colonnes: Record<number, string[]> }

/** FR : une perk proposée en suggestion (clé normalisée + nom FR affiché). / EN: a suggested perk (normalized key + FR display name). */
export interface PerkSuggestion { cle: string; nom: string }

export interface IndexPerksArmes {
  /** FR : itemHash de l'arme → ses colonnes. / EN: weapon itemHash → its columns. */
  armes: Record<number, EntreeIndexArme>;
  /** FR : toutes les perks connues, triées par nom, DÉDOUBLONNÉES par clé (base + améliorée = une seule entrée). / EN: all known perks, sorted, deduped by key. */
  perks: PerkSuggestion[];
}

export interface OptionsIndexPerks {
  /** FR : appelé à chaque morceau avec le nombre d'armes lues jusqu'ici. / EN: called every chunk with the number of weapons read so far. */
  onProgression?: (armesLues: number) => void;
  /** FR : nombre d'armes lues entre deux pauses (le navigateur reste réactif). / EN: weapons read between pauses. */
  tailleLot?: number;
  /** FR : rend la main au navigateur (remplacé par les tests). / EN: yields to the browser (replaced in tests). */
  pause?: () => Promise<void>;
}

const CACHE = new WeakMap<Database, Promise<IndexPerksArmes>>();

/**
 * FR : construit l'index des perks possibles (une seule fois par Manifest chargé), PAR MORCEAUX avec progression. `hashes` = les armes à indexer (le catalogue du jeu, ou les armes possédées). / EN: builds the possible-perks index once per loaded Manifest, in chunks with progress.
 */
export function construireIndexPerksArmes(db: Database, hashes: number[], options: OptionsIndexPerks = {}): Promise<IndexPerksArmes> {
  const existant = CACHE.get(db);
  if (existant) return existant;
  const { onProgression, tailleLot = 100, pause = () => new Promise<void>((r) => setTimeout(r, 0)) } = options;
  const promesse = (async () => {
    const index: IndexPerksArmes = { armes: {}, perks: [] };
    const perksVus = new Map<string, string>();   // clé normalisée → nom affiché (premier vu)
    let lues = 0;
    for (const hash of hashes) {
      try {
        // FR : SANS `inclureMasquees` : les colonnes cosmétiques / ornements ne sont jamais renvoyées, donc jamais indexées.
        const colonnes = obtenirOptionsToutesColonnes(db, hash, [], {});
        const entree: EntreeIndexArme = { colonnes: {} };
        for (const col of colonnes) {
          if (col.masquee) continue;
          const cles = [...new Set(col.options.map((o) => normaliser(o.nom)).filter(Boolean))];
          if (cles.length === 0) continue;
          entree.colonnes[col.socketIndex] = cles;
          for (const o of col.options) {
            const cle = normaliser(o.nom);
            // FR : une perk et sa version améliorée ont le MÊME nom → la même clé → une seule entrée de suggestion.
            if (cle && !perksVus.has(cle)) perksVus.set(cle, o.nom);
          }
        }
        if (Object.keys(entree.colonnes).length > 0) index.armes[hash] = entree;
      } catch { /* arme illisible : simplement absente de l'index */ }
      if (++lues % tailleLot === 0) { onProgression?.(lues); await pause(); }
    }
    onProgression?.(lues);
    index.perks = [...perksVus.entries()].map(([cle, nom]) => ({ cle, nom })).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    return index;
  })();
  CACHE.set(db, promesse);
  promesse.catch(() => CACHE.delete(db));   // un échec n'est pas mis en cache : on pourra réessayer
  return promesse;
}

/**
 * FR : une arme satisfait-elle la recherche de perks ? « ET » : chaque perk cherchée doit être possible sur l'arme. `colonnesDifferentes` : les perks doivent pouvoir occuper des colonnes DISTINCTES (backtracking, ≤ 4 perks) → elles peuvent sortir ensemble sur un même exemplaire. Sinon : chaque perk dans au moins une colonne (éventuellement la même). PAS un XNOR : une arme sans aucune des perks ne correspond pas. / EN: does a weapon match the perk search? AND logic; optional distinct-column matching (backtracking).
 */
export function correspondPerks(index: IndexPerksArmes, itemHash: number, perks: string[], colonnesDifferentes: boolean): boolean {
  const entree = index.armes[itemHash];
  if (!entree) return false;
  const cherches = perks.map((p) => normaliser(p)).filter(Boolean);
  if (cherches.length === 0) return true;
  if (!colonnesDifferentes) {
    const toutes = new Set(Object.values(entree.colonnes).flat());
    return cherches.every((c) => toutes.has(c));
  }
  const colonnes = Object.entries(entree.colonnes).map(([i, cles]) => ({ index: Number(i), cles: new Set(cles) }));
  const prises = new Set<number>();
  const go = (i: number): boolean => {
    if (i >= cherches.length) return true;
    for (const col of colonnes) {
      if (prises.has(col.index) || !col.cles.has(cherches[i])) continue;
      prises.add(col.index);
      if (go(i + 1)) return true;
      prises.delete(col.index);
    }
    return false;
  };
  return go(0);
}

/** FR : suggestions de perks à partir de 2 lettres (clés normalisées filtrées par sous-chaîne), limitées. / EN: perk suggestions from 2 letters on. */
export function suggestionsPerks(index: IndexPerksArmes, texte: string, limite = 10): PerkSuggestion[] {
  const q = normaliser(texte.trim());
  if (q.length < 2) return [];
  return index.perks.filter((p) => p.cle.includes(q)).slice(0, limite);
}

/** FR : clés (noms normalisés) des perks d'une liste de hashes — les perks RÉELLEMENT tirées sur un exemplaire. / EN: normalized keys of a hash list — the perks actually rolled on an instance. */
export function hashesVersClesPerks(db: Database, hashes: number[]): Set<string> {
  const sortie = new Set<string>();
  for (const h of hashes) {
    const nom = obtenirDefinition<DestinyItemDefinition>(db, "DestinyInventoryItemDefinition", h)?.displayProperties?.name;
    if (nom) sortie.add(normaliser(nom));
  }
  return sortie;
}
