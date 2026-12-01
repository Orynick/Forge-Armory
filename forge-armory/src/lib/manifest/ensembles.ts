// FR : ⚠️f AJOUT (02/12/2026, chantier draft-filtre-ensemble, TODO §32, demande de l'utilisateur) - FILTRE « ENSEMBLE D'ARMURE » : le nom de l'ensemble (set Armor 3.0) d'une armure, lu depuis le Manifest via l'index des ensembles (`obtenirBonusSet`, mécanisme déjà éprouvé par le catalogue des armures — aucune invention). Le nom n'est PAS porté par les objets possédés (`GearPiece`) : ce module fournit (1) un RÉSOLVEUR memoïsé par hash (jamais d'exception, undefined = pas d'ensemble/index illisible), et (2) la liste des ensembles DISTINCTS des armures d'une liste — pour alimenter le menu déroulant du filtre avec ce qui est RÉELLEMENT présent. La fonction de liste est PURE et testable : le résolveur est injecté.
// EN: armor-set-name filter support: a memoized Manifest-backed resolver (never throws) and a pure distinct-set lister (injectable resolver, tested).
import { obtenirBonusSet } from "./doctrine";
import { Database } from "sql.js";

/** FR : résout le nom d'ensemble d'un hash d'armure ; undefined = pas d'ensemble (ou Manifest illisible). Ne lève JAMAIS. / EN: armor set name for a hash; never throws. */
export function creerResolverEnsemble(db: Database | null): (itemHash: number) => string | undefined {
  if (!db) return () => undefined;
  const cache = new Map<number, string | undefined>();
  return (itemHash: number) => {
    if (cache.has(itemHash)) return cache.get(itemHash);
    let nom: string | undefined;
    try {
      nom = obtenirBonusSet(db, itemHash)?.nomSet;
    } catch {
      nom = undefined;   // FR : index des ensembles illisible : l'armure n'a simplement pas d'ensemble. / EN: unreadable index: no set.
    }
    cache.set(itemHash, nom);
    return nom;
  };
}

/** FR : les emplacements d'armure (une armure seule peut être filtrée par ensemble). / EN: armor slots. */
export const SLOTS_ARMURE = ["casque", "gants", "torse", "jambes", "marque"] as const;

/** FR : liste TRIÉE des noms d'ensembles DISTINCTS des armures d'une liste (armes ignorées, armures sans ensemble ignorées). PURE : le résolveur est injecté — testable sans Manifest. / EN: sorted distinct set names of the armor in a list; pure, injectable resolver. */
export function ensemblesDistincts(pieces: { slot?: string }[], resoudre: (itemHash: number) => string | undefined): string[] {
  const vus = new Set<string>();
  for (const piece of pieces) {
    if (!piece.slot || !(SLOTS_ARMURE as readonly string[]).includes(piece.slot)) continue;
    const nom = resoudre((piece as { itemHash: number }).itemHash);
    if (nom) vus.add(nom);
  }
  return [...vus].sort((a, b) => a.localeCompare(b, "fr"));
}

/** FR : une pièce passe-t-elle le filtre d'ensemble ? « tous » : toujours vrai ; sinon : ARMURE uniquement, et son ensemble doit être EXACTEMENT celui choisi (pas de recherche texte approximative — décision TODO §32). / EN: does a piece pass the set filter? Armor only, exact match. */
export function passeFiltreEnsemble(piece: { slot?: string; itemHash: number }, ensemble: string, resoudre: (itemHash: number) => string | undefined): boolean {
  if (!piece.slot || !(SLOTS_ARMURE as readonly string[]).includes(piece.slot)) return false;
  return resoudre(piece.itemHash) === ensemble;
}
