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
  /** FR : ⚠️ AJOUT (25/12/2026, C2-4b) - clé de perk normalisée → description normalisée (première non vide ; une entrée par perk, pas par arme). Sert à `effet:`. / EN: ⚠️ ADDED - normalized perk key → normalized description (first non-empty; one entry per perk, not per weapon). Backs `effet:`. */
  descriptions: Record<string, string>;
}

export interface OptionsIndexPerks {
  /** FR : appelé à chaque morceau avec le nombre d'armes lues jusqu'ici. / EN: called every chunk with the number of weapons read so far. */
  onProgression?: (armesLues: number) => void;
  /** FR : nombre d'armes lues entre deux pauses (le navigateur reste réactif). / EN: weapons read between pauses. */
  tailleLot?: number;
  /** FR : rend la main au navigateur (remplacé par les tests). / EN: yields to the browser (replaced in tests). */
  pause?: () => Promise<void>;
}

// FR : ⚠️ CORRIGÉ (25/12/2026, BUG-INDEX-PERKS-PARTAGE, C2-4 bis) - le cache gardait UNE promesse par base : un second appel avec d'autres `hashes` rendait l'index du premier sans rien relire (l'Inventaire indexait ses armes possédées, puis la Collection cherchait dans cet index incomplet). Le cache garde maintenant, par base, la promesse de l'index en cours/valide ET l'ensemble des hashes DÉJÀ LUS : un appel dont tous les hashes sont lus rend le même objet sans relire ; un appel avec des hashes non lus enchaîne sur la promesse en cours, ne lit QUE les manquants, et rend un NOUVEL objet (armes + perks fusionnées, dédoublonnées par clé, triées) qui devient la valeur du cache. Un échec ne reste pas en cache : le cache revient à l'index valide d'avant. / EN: ⚠️ FIXED - the cache kept ONE promise per DB: a second call with other `hashes` returned the first index without re-reading. The cache now keeps, per DB, the current/valid index promise AND the set of ALREADY-READ hashes: a call whose hashes are all read returns the same object without re-reading; a call with unread hashes chains on the current promise, reads ONLY the missing ones, and returns a NEW object (merged, deduped, sorted) which becomes the cached value. A failure is not kept in cache: the cache falls back to the previous valid index.
// FR : ⚠️ CORRIGÉ (25/12/2026, BUG-INDEX-PERKS-PARTAGE, relecture PR #149) - chemin d'échec : l'entrée de cache garde le DERNIER INDEX VALIDE (`dernierValide`) ; chaque complément est construit sur `precedent.catch(() => dernierValide)`, donc si le complément d'avant a échoué, le suivant repart du dernier index valide et relit ses propres manquants (les hashes de l'appel échoué ne sont pas commis dans `lus`) ; en cas d'échec, `entree.promesse` est remis sur le dernier index valide, JAMAIS sur une promesse rejetée (l'entrée n'est supprimée que s'il n'y a encore aucun index valide). / EN: ⚠️ FIXED - failure path: the cache entry keeps the LAST VALID index (`dernierValide`); each completion builds on `precedent.catch(() => dernierValide)`, so if the previous completion failed, the next one restarts from the last valid index and re-reads its own missing hashes; on failure, `entree.promesse` is reset to the last valid index, never to a rejected promise.
interface EntreeCacheIndex {
  promesse: Promise<IndexPerksArmes>;
  dernierValide: Promise<IndexPerksArmes> | null;
  lus: Set<number>;
}
const CACHE = new WeakMap<Database, EntreeCacheIndex>();
const INDEX_VIDE: IndexPerksArmes = { armes: {}, perks: [], descriptions: {} };

/**
 * FR : construit l'index des perks possibles, PAR MORCEAUX avec progression. `hashes` = les armes à indexer (le catalogue du jeu, ou les armes possédées) ; les hashes déjà lus pour ce Manifest ne sont pas relus, les nouveaux complètent l'index (nouvel objet). / EN: builds the possible-perks index in chunks with progress; already-read hashes for this Manifest are not re-read, new ones complete the index (new object).
 */
export function construireIndexPerksArmes(db: Database, hashes: number[], options: OptionsIndexPerks = {}): Promise<IndexPerksArmes> {
  let entree = CACHE.get(db);
  if (!entree) { const vide = Promise.resolve(INDEX_VIDE); entree = { promesse: vide, dernierValide: null, lus: new Set() }; CACHE.set(db, entree); }
  const manquants = [...new Set(hashes)].filter((h) => !entree.lus.has(h));
  if (manquants.length === 0) return entree.promesse;   // tout est déjà lu : même objet, aucune relecture
  const { onProgression, tailleLot = 100, pause = () => new Promise<void>((r) => setTimeout(r, 0)) } = options;
  const precedent = entree.promesse;
  const lusAvant = entree.lus;
  // FR : ⚠️ CORRIGÉ (25/12/2026, relecture PR #149) - rattrapage sur le dernier index valide : un complément lancé après un échec repart de là au lieu d'hériter du rejet.
  const promesse = precedent.catch(() => entree!.dernierValide ?? Promise.resolve(INDEX_VIDE)).then(async (index) => {
    // FR : les manquants sont recalculés À L'EXÉCUTION (après le précédent), pas au moment de l'appel : deux appels simultanés ne lisent aucune arme deux fois.
    const manquants = [...new Set(hashes)].filter((h) => !entree!.lus.has(h));
    if (manquants.length === 0) return index;   // tout a été lu entre-temps : même objet
    const lusNouvelle = new Set(entree!.lus);
    const armes: Record<number, EntreeIndexArme> = { ...index.armes };
    const perksVus = new Map(index.perks.map((p) => [p.cle, p.nom]));
    const descriptions = { ...index.descriptions };   // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - les descriptions fusionnent aussi dans le complément. / EN: ⚠️ ADDED - descriptions merge in the completion too.
    let lues = 0;
    for (const hash of manquants) {
      lusNouvelle.add(hash);   // « lus », même si la lecture échoue ou ne donne aucune colonne : on ne les relit pas
      try {
        // FR : SANS `inclureMasquees` : les colonnes cosmétiques / ornements ne sont jamais renvoyées, donc jamais indexées.
        const colonnes = obtenirOptionsToutesColonnes(db, hash, [], {});
        const entreeArme: EntreeIndexArme = { colonnes: {} };
        for (const col of colonnes) {
          if (col.masquee) continue;
          const cles = [...new Set(col.options.map((o) => normaliser(o.nom)).filter(Boolean))];
          if (cles.length === 0) continue;
          entreeArme.colonnes[col.socketIndex] = cles;
          for (const o of col.options) {
            const cle = normaliser(o.nom);
            // FR : une perk et sa version améliorée ont le MÊME nom → la même clé → une seule entrée de suggestion.
            if (cle && !perksVus.has(cle)) perksVus.set(cle, o.nom);
            // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - première description NON VIDE gardée sous la clé (l'améliorée partage la clé).
            const desc = o.description ? normaliser(o.description) : "";
            if (cle && desc && !descriptions[cle]) descriptions[cle] = desc;
          }
        }
        if (Object.keys(entreeArme.colonnes).length > 0) armes[hash] = entreeArme;
      } catch { /* arme illisible : simplement absente de l'index */ }
      if (++lues % tailleLot === 0) { onProgression?.(lues); await pause(); }
    }
    onProgression?.(lues);
    const nouvel: IndexPerksArmes = { armes, perks: [...perksVus.entries()].map(([cle, nom]) => ({ cle, nom })).sort((a, b) => a.nom.localeCompare(b.nom, "fr")), descriptions };
    entree!.lus = lusNouvelle;            // validation : les hashes lus sont commis
    entree!.dernierValide = Promise.resolve(nouvel);   // ⚠️ CORRIGÉ (25/12/2026, relecture PR #149) : dernier index valide mémorisé
    return nouvel;
  });
  entree.promesse = promesse;   // les appels simultanés s'enchaînent sur cette promesse
  promesse.catch(() => {
    if (CACHE.get(db) === entree && entree.promesse === promesse) {
      // FR : ⚠️ CORRIGÉ (25/12/2026, relecture PR #149) - un échec ne reste pas en cache : `promesse` retombe sur le DERNIER INDEX VALIDE (jamais sur une promesse rejetée) ; l'entrée n'est supprimée que s'il n'y a encore aucun index valide.
      if (entree.dernierValide === null) CACHE.delete(db); else { entree.promesse = entree.dernierValide; entree.lus = lusAvant; }
    }
  });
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

// FR : ⚠️ AJOUT (25/12/2026, C2-4b) - concaténation des descriptions des perks de TOUTES les colonnes de l'arme (pour `effet:` en mode « possibles ») ; null si l'arme n'est pas dans l'index. / EN: ⚠️ ADDED - concatenated descriptions of all the weapon's column perks (for `effet:` in "possible" mode); null if the weapon is not in the index.
export function effetsArme(index: IndexPerksArmes, itemHash: number): string | null {
  const entree = index.armes[itemHash];
  if (!entree) return null;
  const cles = [...new Set(Object.values(entree.colonnes).flat())];
  return cles.map((c) => index.descriptions[c] ?? "").filter(Boolean).join(" ");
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

// FR : ⚠️ AJOUT (26/12/2026, C2-6b, décision Ory 26/12/2026) - index FUSIONNÉ bilingue : l'index EN est construit avec la MÊME fonction sur `dbEn` (propre cache C2-4 bis), puis fusionné ici. Armes = union par colonne socket (FR d'abord, puis les clés EN nouvelles) ; perks = FR d'abord puis les clés EN nouvelles ; descriptions = union, FR prioritaire. `correspondPerks`/`suggestionsPerks`/`effetsArme` restent INCHANGÉS et sont appelés sur l'index fusionné. Sans `dbEn` : on n'appelle jamais cette fonction, rien ne change. Mémoïsé (WeakMap double : fr→en et en→fr rendent le même objet). / EN: ⚠️ ADDED - bilingual merged index: the EN index is built with the SAME function on `dbEn` (own C2-4 bis cache), then merged here; the search functions stay unchanged and run on the merged index.
const MEMO_FUSION = new WeakMap<IndexPerksArmes, WeakMap<IndexPerksArmes, IndexPerksArmes>>();

export function fusionnerIndexBilingue(fr: IndexPerksArmes, en: IndexPerksArmes): IndexPerksArmes {
  const memoA = MEMO_FUSION.get(fr);
  const memoB = MEMO_FUSION.get(en);
  if (memoA?.has(en)) return memoA.get(en)!;
  if (memoB?.has(fr)) return memoB.get(fr)!;
  const armes: Record<number, EntreeIndexArme> = {};
  for (const hash of new Set([...Object.keys(fr.armes), ...Object.keys(en.armes)].map(Number))) {
    const a = fr.armes[hash];
    const b = en.armes[hash];
    if (!b) { if (a) armes[hash] = a; continue; }
    if (!a) { armes[hash] = b; continue; }
    const colonnes: Record<number, string[]> = {};
    for (const col of new Set([...Object.keys(a.colonnes), ...Object.keys(b.colonnes)].map(Number))) {
      const ca = a.colonnes[col] ?? [];
      const cb = b.colonnes[col] ?? [];
      colonnes[col] = [...ca, ...cb.filter((c) => !ca.includes(c))];   // FR d'abord, puis les clés EN nouvelles
    }
    armes[hash] = { colonnes };
  }
  const perks: PerkSuggestion[] = [...fr.perks];
  const vus = new Set(fr.perks.map((p) => p.cle));
  for (const p of en.perks) if (!vus.has(p.cle)) { perks.push(p); vus.add(p.cle); }
  const descriptions = { ...en.descriptions, ...fr.descriptions };   // union, FR prioritaire
  const fusion: IndexPerksArmes = { armes, perks, descriptions };
  if (!memoA) MEMO_FUSION.set(fr, new WeakMap());
  if (!memoB) MEMO_FUSION.set(en, new WeakMap());
  MEMO_FUSION.get(fr)!.set(en, fusion);
  MEMO_FUSION.get(en)!.set(fr, fusion);
  return fusion;
}
