// FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-5a) - module PUR de l'explorateur des armures : décide quelles armures passent, COMMUN à Inventaire et Collection, sans React. Les données du jeu (texte des effets : perk exotique, bonus d'ensemble) passent par le `ContexteArmures` fourni par l'écran. / EN: ⚠️ ADDED - PURE armor-explorer module: decides which armor pieces pass, SHARED by Inventory and Collection, no React. Game data (effect text: exotic perk, set bonus) comes through the screen-provided `ContexteArmures`.
import { analyserRequete, correspondTexte, type CleCritere } from "../recherche/requete";
import { normaliser } from "../manifest/search";
import type { EtatObtention } from "../manifest/catalogueArmes";

/** FR : clés de critères acceptées par l'explorateur des armures (spec §2.5 : « Clés de recherche permises : `effet` »). / EN: criterion keys accepted by the armor explorer (spec §2.5: only `effet`). */
export const CLES_ARMURES: readonly CleCritere[] = ["effet"];

/** FR : une armure telle que l'explorateur la voit (Inventaire ou Collection). / EN: an armor piece as the explorer sees it (Inventory or Collection). */
export interface ArmureExplorable {
  cle: string;                 // identifiant d'exemplaire (Inventaire) ou hash (Collection)
  hash: number;
  nom: string;
  ensemble?: string;           // nom de l'ensemble d'armure (Armor 3.0)
  classe?: string;              // clé de classe : "titan" | "chasseur" | "arcaniste"
  slot: string;                // "casque" | "gants" | "torse" | "jambes" | "marque"
  rarete?: string;
  exotique: boolean;
  lieu?: string;               // Inventaire : p.origine
  simulee?: boolean;            // Inventaire
  obtention?: EtatObtention;   // Collection : classerObtention(collectibleHash, obtenus)
  dansCollections?: boolean;  // Collection : vrai si collectibleHash (« Définitions »)
}

export interface ReglagesArmures {
  classe: string;              // "toutes" ou une clé de classe
  slot: string;                // "tous" ou un slot
  rarete: string;              // "toutes" ou une rareté
  ensemble: string;           // "tous" ou un nom d'ensemble
  simulation: "toutes" | "simulees";   // Inventaire
  doublons: "tous" | "doublons";
  lieu: string;                // "tous" ou une clé de LIEUX (Inventaire)
  obtention: "toutes" | "obtenues" | "jamais";   // Collection
  definitions: "collections" | "hors" | "toutes";   // Collection
}

/** FR : réglages neutres : tout passe. / EN: neutral settings: everything passes. */
export const REGLAGES_ARMURES_PAR_DEFAUT: ReglagesArmures = {
  classe: "toutes",
  slot: "tous",
  rarete: "toutes",
  ensemble: "tous",
  simulation: "toutes",
  doublons: "tous",
  lieu: "tous",
  obtention: "toutes",
  definitions: "collections",
};

/** FR : ce que le module ne sait pas calculer seul (base du jeu) : fourni par l'écran. / EN: what the module cannot compute alone (game DB): provided by the screen. */
export interface ContexteArmures {
  /** FR : texte des effets affichés par la fenêtre Détails (description du perk exotique + bonus d'ensemble) ; null si inconnu. / EN: effect text shown by the Details window (exotic perk description + set bonus); null when unknown. */
  effetsDe(a: ArmureExplorable): string | null;
}

/**
 * FR : quelles armures passent ? Texte analysé par `analyserRequete(texte, CLES_ARMURES)` ; mots libres : règle « tous les mots » dans nom + ensemble, avec `+`, `-`, `"phrase exacte"` ; critère `effet:` (ET entre étiquettes, exclusions permises) : la valeur normalisée est contenue dans `ctx.effetsDe(a)`, null → l'armure ne passe pas. Réglages à égalité ; « doublons » = hash présent au moins 2 fois dans la liste COMPLÈTE avant tout filtre ; un champ absent n'est jamais écarté par un réglage à sa valeur par défaut. Résultat trié par nom (fr), stable. / EN: which armor pieces pass? Text parsed by `analyserRequete(texte, CLES_ARMURES)`; free words: "all words" rule over name + set name, with `+`, `-`, `"exact phrase"`; criterion `effet:` (AND between tags, exclusions allowed): the normalized value is contained in `ctx.effetsDe(a)`, null → the piece fails. Settings by equality; "doublons" = hash present at least twice in the COMPLETE list before any filter; an absent field is never filtered out by a default-valued setting. Result sorted by name (fr), stable.
 */
export function filtrerArmuresExplorateur(armures: readonly ArmureExplorable[], texte: string, reglages: ReglagesArmures, ctx: ContexteArmures): ArmureExplorable[] {
  const requete = analyserRequete(texte, CLES_ARMURES);
  // FR : doublons = hash présent au moins deux fois dans la liste complète, avant tout filtre. / EN: duplicates = hash present at least twice in the complete list, before any filter.
  const compteParHash = new Map<number, number>();
  for (const a of armures) compteParHash.set(a.hash, (compteParHash.get(a.hash) ?? 0) + 1);

  const effets = requete.criteres.filter((c) => c.cle === "effet" && !c.exclu).map((c) => normaliser(c.valeur));
  const effetsExclus = requete.criteres.filter((c) => c.cle === "effet" && c.exclu).map((c) => normaliser(c.valeur));

  return armures
    .filter((a) => {
      // FR : mots libres (règle « tous »), +, -, "phrase" : cherchés dans nom + ensemble. / EN: free words ("all" rule), +, -, "phrase": searched in name + set name.
      const haystack = `${a.nom} ${a.ensemble ?? ""}`;
      if (!correspondTexte(haystack, requete, false, "tous")) return false;
      // FR : ⚠️ CORRIGÉ (26/12/2026, C2-5a relecture PR #151) - plusieurs effet: = ET (every, pas some), comme perk: ; et `ctx.effetsDe` n'est lu que si une étiquette effet: est posée. / EN: ⚠️ CORRECTED - several effet: = AND (every, not some), like perk:; and `ctx.effetsDe` is only read when an effet: tag is set.
      if (effets.length > 0 || effetsExclus.length > 0) {
        const texteEffets = ctx.effetsDe(a);
        if (effets.length > 0) {
          if (texteEffets === null) return false;
          const e = normaliser(texteEffets);
          if (!effets.every((v) => e.includes(v))) return false;
        }
        if (texteEffets !== null) {
          const e = normaliser(texteEffets);
          for (const v of effetsExclus) if (e.includes(v)) return false;
        }
      }
      // FR : réglages, à égalité. / EN: settings, by equality.
      if (reglages.classe !== "toutes" && a.classe !== reglages.classe) return false;
      if (reglages.slot !== "tous" && a.slot !== reglages.slot) return false;
      if (reglages.rarete !== "toutes" && a.rarete !== reglages.rarete) return false;
      if (reglages.ensemble !== "tous" && a.ensemble !== reglages.ensemble) return false;
      if (reglages.lieu !== "tous" && a.lieu !== reglages.lieu) return false;
      if (reglages.simulation === "simulees" && !a.simulee) return false;
      if (reglages.doublons === "doublons" && (compteParHash.get(a.hash) ?? 0) < 2) return false;
      if (reglages.definitions === "collections" && a.dansCollections === false) return false;
      if (reglages.definitions === "hors" && a.dansCollections === true) return false;
      if (reglages.obtention === "obtenues" && a.obtention !== "obtenu") return false;
      if (reglages.obtention === "jamais" && a.obtention !== "jamais") return false;
      return true;
    })
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}
