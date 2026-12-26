// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-4a) - module PUR de l'explorateur des armes : décide quelles armes passent, COMMUN à Inventaire (C2-4a) et Collection (C2-4b), sans React. Les données du jeu (index des perks, descriptions, source, anti-champion) passent par le `ContexteArmes` fourni par l'écran. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-4a) - PURE weapon-explorer module: decides which weapons pass, SHARED by Inventory (C2-4a) and Collection (C2-4b), no React. Game data (perk index, descriptions, source, anti-champion) comes through the screen-provided `ContexteArmes`.
import { analyserRequete, correspondTexte, type CleCritere } from "../recherche/requete";
import { normaliser } from "../manifest/search";
import type { ElementFiltre } from "../manifest/doctrine";
import type { EtatObtention } from "../manifest/catalogueArmes";   // ⚠️ AJOUT (25/12/2026, C2-4b) : type seul, pour le champ `obtention` de la Collection
import { LIBELLES_ELEMENT_FR } from "../../data/libellesElements";
import { SOURCE_FILTER_SUGGESTIONS } from "../../data/sourceFilter";

/** FR : clés de critères acceptées par l'explorateur des armes. / EN: criterion keys accepted by the weapon explorer. */
export const CLES_ARMES: readonly CleCritere[] = ["perk", "element", "type", "source", "effet"];

/** FR : une arme telle que l'explorateur la voit (Inventaire ou Collection). / EN: a weapon as the explorer sees it (Inventory or Collection). */
export interface ArmeExplorable {
  cle: string;                 // identifiant d'exemplaire (Inventaire) ou hash (Collection)
  hash: number;
  nom: string;
  type?: string;               // « Fusil à pompe »…
  slot: string;                // "cinetique" | "energie" | "lourde"
  rarete?: string;
  element: ElementFiltre | null;
  archetype?: string;          // obtenirArmatureArme(db, hash)?.nom
  lieu?: string;               // Inventaire : p.origine
  faconnee?: boolean;          // Inventaire
  simulee?: boolean;           // Inventaire
  // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - Collection seulement (absents en Inventaire : jamais écartés par ces réglages). / EN: ⚠️ ADDED - Collection only (absent in Inventory: never filtered out by these settings).
  nomAnglais?: string;          // nom anglais (base EN chargée) : cherché par les mots libres (différence (c))
  obtention?: EtatObtention;   // classerObtention(collectibleHash, obtenus)
  dansCollections?: boolean;  // vrai si l'arme a un collectibleHash (« Définitions »)
}

export interface ReglagesArmes {
  slot: string;                // "tous" ou une clé de LIBELLES_SLOT
  rarete: string;              // "toutes" ou une rareté
  antiChampion: string;        // "tous" | "implacable" | "surcharge" | "bloqueur"
  archetype: string;           // "tous" ou un nom
  faconnee: "toutes" | "faconnees" | "non-faconnees";
  simulation: "toutes" | "simulees";
  doublons: "tous" | "doublons";
  lieu: string;                // "tous" ou une clé de LIEUX
  perks: "tirees" | "possibles";
  colonnesDifferentes: boolean;
  // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - Collection : « Obtenue ou non » et « Définitions ». / EN: ⚠️ ADDED - Collection: "Obtained or not" and "Definitions".
  obtention: "toutes" | "obtenues" | "jamais";
  definitions: "collections" | "hors" | "toutes";
}

/** FR : réglages neutres : tout passe ; perks « tirées », colonnes différentes. / EN: neutral settings: everything passes; perks "tirées", distinct columns. */
export const REGLAGES_ARMES_PAR_DEFAUT: ReglagesArmes = {
  slot: "tous",
  rarete: "toutes",
  antiChampion: "tous",
  archetype: "tous",
  faconnee: "toutes",
  simulation: "toutes",
  doublons: "tous",
  lieu: "tous",
  perks: "tirees",
  colonnesDifferentes: true,
  obtention: "toutes",
  definitions: "collections",
};

/** FR : ce que le module ne sait pas calculer seul (base du jeu, index des perks) : fourni par l'écran. / EN: what the module cannot compute alone (game DB, perk index): provided by the screen. */
export interface ContexteArmes {
  /** FR : noms normalisés des perks de l'arme (tirées ou possibles, selon le réglage) ; null si pas encore connus (index en préparation). / EN: normalized perk names of the weapon (rolled or possible, per setting); null when not yet known (index in preparation). */
  perksDe(a: ArmeExplorable): ReadonlySet<string> | null;
  /** FR : correspondance des critères perk : (toutes les perks exigées) ; null si l'index n'est pas prêt. / EN: perk criteria matching: (all required perks); null when the index is not ready. */
  correspondPerks(a: ArmeExplorable, cles: readonly string[], colonnesDifferentes: boolean): boolean | null;
  /** FR : descriptions normalisées des perks de l'arme (tirées ou possibles) ; null si inconnues. / EN: normalized perk descriptions of the weapon (rolled or possible); null when unknown. */
  effetsDe(a: ArmeExplorable): string | null;
  /** FR : matchesSourceFilter(jointureSource(db, hash), valeur). / EN: matchesSourceFilter(jointureSource(db, hash), valeur). */
  sourceCorrespond(a: ArmeExplorable, valeur: string): boolean;
  /** FR : obtenirAntiChampion(db, hash). / EN: obtenirAntiChampion(db, hash). */
  antiChampionDe(a: ArmeExplorable): string | undefined;
}

// FR : « Arc » est aussi accepté pour la clé `arc` (libellé anglais toléré), en plus des libellés français de LIBELLES_ELEMENT_FR (« Cryo-électrique »…). / EN: "Arc" is also accepted for the `arc` key (tolerated English label), besides the French labels of LIBELLES_ELEMENT_FR ("Cryo-électrique"…).
const VERS_CLE_ELEMENT: Record<string, ElementFiltre> = { cinetique: "cinetique", arc: "arc" };
for (const [cle, libelle] of Object.entries(LIBELLES_ELEMENT_FR)) {
  if (cle === "prismatique") continue;
  VERS_CLE_ELEMENT[normaliser(cle)] = cle as ElementFiltre;
  VERS_CLE_ELEMENT[normaliser(libelle)] = cle as ElementFiltre;
}

function resoudreCleElement(valeur: string): string {
  return VERS_CLE_ELEMENT[normaliser(valeur)] ?? normaliser(valeur);   // valeur inconnue : gardée telle quelle, elle ne correspondra à rien
}

function sansEspacesTirets(texte: string): string {
  return normaliser(texte).replace(/[\s-]+/g, "");
}

// FR : la valeur d'une entrée de SOURCE_FILTER_SUGGESTIONS, ou son libellé normalisé ; sinon la valeur brute (qui ne correspondra à rien). / EN: a SOURCE_FILTER_SUGGESTIONS entry's `valeur`, or its normalized label; else the raw value (which will match nothing).
function resoudreSource(valeur: string): string {
  const trouvee = SOURCE_FILTER_SUGGESTIONS.find((e) => e.valeur === valeur)
    ?? SOURCE_FILTER_SUGGESTIONS.find((e) => normaliser(e.libelle) === normaliser(valeur));
  return trouvee?.valeur ?? valeur;
}

/**
 * FR : quelles armes passent ? Texte analysé par `analyserRequete(texte, CLES_ARMES)` ; mots libres : règle « tous les mots » dans nom + type + archétype + noms des perks (`ctx.perksDe`) ; critères `perk:` (tous, via `ctx.correspondPerks`, null = ne passe pas), `élément:`/`type:`/`source:` (au moins une valeur de la clé, ET entre clés), `effet:` (contenu dans `ctx.effetsDe`, null = ne passe pas) ; un critère exclu retire les armes qui y correspondent ; une valeur inconnue ne trouve rien. Réglages à égalité ; « doublons » calculé sur la liste COMPLÈTE avant tout filtre (hash présent au moins 2 fois). Résultat trié par nom (fr). / EN: which weapons pass? Text parsed by `analyserRequete(texte, CLES_ARMES)`; free words: "all words" rule over name + type + archetype + perk names (`ctx.perksDe`); criteria `perk:` (all, via `ctx.correspondPerks`, null = fails), `element:`/`type:`/`source:` (at least one value of the key, AND across keys), `effet:` (contained in `ctx.effetsDe`, null = fails); an excluded criterion removes matching weapons; an unknown value matches nothing. Settings by equality; "doublons" computed on the COMPLETE list before any filter (hash present at least twice). Result sorted by name (fr).
 */
export function filtrerArmesExplorateur(armes: readonly ArmeExplorable[], texte: string, reglages: ReglagesArmes, ctx: ContexteArmes): ArmeExplorable[] {
  const requete = analyserRequete(texte, CLES_ARMES);
  // FR : doublons = hash présent au moins deux fois dans la liste complète, avant tout filtre. / EN: duplicates = hash present at least twice in the complete list, before any filter.
  const compteParHash = new Map<number, number>();
  for (const a of armes) compteParHash.set(a.hash, (compteParHash.get(a.hash) ?? 0) + 1);

  const perksRequises = requete.criteres.filter((c) => c.cle === "perk" && !c.exclu).map((c) => normaliser(c.valeur));
  const perksExclues = requete.criteres.filter((c) => c.cle === "perk" && c.exclu).map((c) => normaliser(c.valeur));
  const elements = requete.criteres.filter((c) => c.cle === "element" && !c.exclu).map((c) => resoudreCleElement(c.valeur));
  const elementsExclus = requete.criteres.filter((c) => c.cle === "element" && c.exclu).map((c) => resoudreCleElement(c.valeur));
  const types = requete.criteres.filter((c) => c.cle === "type" && !c.exclu).map((c) => sansEspacesTirets(c.valeur));
  const typesExclus = requete.criteres.filter((c) => c.cle === "type" && c.exclu).map((c) => sansEspacesTirets(c.valeur));
  const sources = requete.criteres.filter((c) => c.cle === "source" && !c.exclu).map((c) => resoudreSource(c.valeur));
  const sourcesExclues = requete.criteres.filter((c) => c.cle === "source" && c.exclu).map((c) => resoudreSource(c.valeur));
  const effets = requete.criteres.filter((c) => c.cle === "effet" && !c.exclu).map((c) => normaliser(c.valeur));
  const effetsExclus = requete.criteres.filter((c) => c.cle === "effet" && c.exclu).map((c) => normaliser(c.valeur));

  return armes
    .filter((a) => {
      // FR : mots libres (règle « tous »), +, -, "phrase" : cherchés dans nom, type, archétype et noms des perks ; perks inconnues (null) → nom/type/archétype seulement. / EN: free words ("all" rule), +, -, "phrase": searched in name, type, archetype and perk names; unknown perks (null) → name/type/archetype only.
      const perks = ctx.perksDe(a);
      // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - le nom anglais participe aux mots libres quand la base EN est chargée (différence (c) de la spec §2.4). / EN: ⚠️ ADDED - the English name joins the free words when the EN base is loaded (accepted difference (c)).
      const haystack = [a.nom, a.nomAnglais ?? "", a.type ?? "", a.archetype ?? "", ...(perks ? [...perks] : [])].join(" ");
      if (!correspondTexte(haystack, requete, false, "tous")) return false;
      // FR : perk: toutes les perks exigées ; index pas prêt (null) → l'arme ne passe pas. / EN: perk: all required perks; index not ready (null) → the weapon fails.
      if (perksRequises.length > 0 && ctx.correspondPerks(a, perksRequises, reglages.colonnesDifferentes) !== true) return false;
      for (const p of perksExclues) if (ctx.correspondPerks(a, [p], reglages.colonnesDifferentes) === true) return false;
      // FR : élément / type / source : au moins une valeur de la même clé (OU) ; clés différentes : ET. / EN: element / type / source: at least one value of the same key (OR); different keys: AND.
      if (elements.length > 0 && !elements.includes(a.element ?? "")) return false;
      for (const e of elementsExclus) if (a.element === e) return false;
      if (types.length > 0 && !types.includes(sansEspacesTirets(a.type ?? ""))) return false;
      for (const t of typesExclus) if (sansEspacesTirets(a.type ?? "") === t) return false;
      if (sources.length > 0 && !sources.some((v) => ctx.sourceCorrespond(a, v))) return false;
      for (const v of sourcesExclues) if (ctx.sourceCorrespond(a, v)) return false;
      // FR : ⚠️ CORRIGÉ (26/12/2026, C2-5a relecture PR #151) - plusieurs effet: = ET (every, pas some), comme perk: ; et `ctx.effetsDe` n'est lu que si une étiquette effet: est posée. / EN: ⚠️ CORRECTED - several effet: = AND (every, not some), like perk:; and `ctx.effetsDe` is only read when an effet: tag is set.
      if (effets.length > 0 || effetsExclus.length > 0) {
        const descriptions = ctx.effetsDe(a);
        if (effets.length > 0) {
          if (descriptions === null) return false;
          const e = normaliser(descriptions);
          if (!effets.every((v) => e.includes(v))) return false;
        }
        if (descriptions !== null) {
          const e = normaliser(descriptions);
          for (const v of effetsExclus) if (e.includes(v)) return false;
        }
      }
      // FR : réglages, à égalité. / EN: settings, by equality.
      if (reglages.slot !== "tous" && a.slot !== reglages.slot) return false;
      if (reglages.rarete !== "toutes" && a.rarete !== reglages.rarete) return false;
      if (reglages.antiChampion !== "tous" && ctx.antiChampionDe(a) !== reglages.antiChampion) return false;
      if (reglages.archetype !== "tous" && a.archetype !== reglages.archetype) return false;
      if (reglages.lieu !== "tous" && a.lieu !== reglages.lieu) return false;
      if (reglages.faconnee === "faconnees" && !a.faconnee) return false;
      if (reglages.faconnee === "non-faconnees" && a.faconnee) return false;
      if (reglages.simulation === "simulees" && !a.simulee) return false;
      if (reglages.doublons === "doublons" && (compteParHash.get(a.hash) ?? 0) < 2) return false;
      // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - « Définitions » : une arme SANS le champ (Inventaire) n'est jamais écartée ; « Obtainue ou non » : une arme sans état n'est écartée que si le réglage n'est pas « toutes » (comme `filtrerArmes`). / EN: ⚠️ ADDED - "Definitions": a weapon WITHOUT the field (Inventory) is never filtered out; "Obtained": a weapon without state is filtered out unless the setting is "toutes" (like `filtrerArmes`).
      if (reglages.definitions === "collections" && a.dansCollections === false) return false;
      if (reglages.definitions === "hors" && a.dansCollections === true) return false;
      if (reglages.obtention === "obtenues" && a.obtention !== "obtenu") return false;
      if (reglages.obtention === "jamais" && a.obtention !== "jamais") return false;
      return true;
    })
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}
