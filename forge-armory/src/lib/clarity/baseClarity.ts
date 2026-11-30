// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, LOT 4 de la spec « armes : statistiques, recherche par perks, Clarity ») - BASE CLARITY, partie PURE (aucune entrée/sortie navigateur) : lecture tolérante de la base « Live-Clarity-Database » (https://github.com/Database-Clarity/Live-Clarity-Database), décision de retéléchargement via `versions.json`, orchestration avec dépendances INJECTÉES (testable à fond). Le câblage navigateur (fetch + IndexedDB) est dans `clarity.ts`.
//   - Source : `descriptions/clarity.json` (~2 Mo, ~1 700 entrées), keyed par HASH de perk : chaque entrée = { hash, name, type, descriptions: { en: [blocs] } }, un bloc = { linesContent: [{ text, classNames?, link? }] } ou { classNames: ["spacer"] }. Les lignes portent les marqueurs `pve` / `pvp` / `enhancedArrow` (la flèche 👅 est DANS le texte).
//   - LECTURE TOLÉRANTE (risque spec §7) : si Clarity change son format, `extraireDescription` renvoie null et l'encart disparaît SANS rien casser.
//   - Contenu affiché TEL QUEL (anglais) : les conditions de Clarity interdisent de modifier leur base sans le signaler (traduction FR à négocier avec eux, hors lot).
// EN: ADDED - Clarity live database, PURE part: tolerant parsing, version-check download decision, orchestration with INJECTED dependencies (fully testable). Browser wiring (fetch + IndexedDB) lives in `clarity.ts`.

/** FR : racine raw du dépôt GitHub de la base live de Clarity (branche `live`). / EN: raw root of Clarity's live database repo (branch `live`). */
export const URL_BASE_CLARITY = "https://raw.githubusercontent.com/Database-Clarity/Live-Clarity-Database/live";
export const URL_VERSIONS_CLARITY = `${URL_BASE_CLARITY}/versions.json`;
export const URL_DESCRIPTIONS_CLARITY = `${URL_BASE_CLARITY}/descriptions/clarity.json`;
/** FR : clé de l'entrée dans le magasin IndexedDB « clarity ». / EN: key of the entry in the "clarity" IndexedDB store. */
export const CLE_CACHE_CLARITY = "descriptions";
export const LIEN_SITE_CLARITY = "https://d2clarity.com";
export const LIEN_DISCORD_CLARITY = "https://d2clarity.com/discord";

/** FR : une ligne de description déjà interprétée (un bloc = une ligne affichée, les `linesContent` du bloc sont joints). / EN: one interpreted description line (one block = one displayed line, the block's `linesContent` joined). */
export interface LigneClarity {
  texte: string;
  /** FR : séparateur visuel (bloc `spacer`). / EN: visual separator (spacer block). */
  separateur: boolean;
  pve: boolean;
  pvp: boolean;
  /** FR : la ligne porte le marqueur `enhancedArrow` (flèche 👅 des versions améliorées, déjà dans le texte). / EN: line carries the `enhancedArrow` marker. */
  amelioree: boolean;
  lien?: string;
}

export interface DescriptionClarity {
  hash: number;
  nom?: string;
  type?: string;
  lignes: LigneClarity[];
}

function estObjet(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function classesDe(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((c): c is string => typeof c === "string") : [];
}

/**
 * FR : interprète les blocs `descriptions.en` d'une entrée Clarity. TOLÉRANT : renvoie null si la forme n'est pas reconnue. Les `linesContent` d'un bloc sont JOINTS en une seule ligne (dans la vraie base, un bloc = une phrase éclatée en morceaux, ex. « …every » + 👅 + « 5 seconds. »). / EN: interprets the `descriptions.en` blocks of a Clarity entry. TOLERANT: null if the shape is not recognized.
 */
export function extraireLignes(blocs: unknown): LigneClarity[] | null {
  if (!Array.isArray(blocs)) return null;
  const lignes: LigneClarity[] = [];
  for (const bloc of blocs) {
    if (!estObjet(bloc)) continue;
    if (classesDe(bloc.classNames).includes("spacer")) {
      lignes.push({ texte: "", separateur: true, pve: false, pvp: false, amelioree: false });
      continue;
    }
    if (!Array.isArray(bloc.linesContent)) continue;
    let texte = "";
    let pve = false;
    let pvp = false;
    let amelioree = false;
    let lien: string | undefined;
    for (const ligne of bloc.linesContent) {
      if (!estObjet(ligne)) continue;
      if (typeof ligne.text === "string") texte += ligne.text;
      const cls = classesDe(ligne.classNames);
      if (cls.includes("pve")) pve = true;
      if (cls.includes("pvp")) pvp = true;
      if (cls.includes("enhancedArrow")) amelioree = true;
      if (lien === undefined && typeof ligne.link === "string") lien = ligne.link;
    }
    if (texte === "" && !amelioree) continue;
    lignes.push({ texte, separateur: false, pve, pvp, amelioree, lien });
  }
  return lignes.length > 0 ? lignes : null;
}

/**
 * FR : extrait la description d'UNE entrée brute de la base (clé = hash en chaîne). Renvoie null si l'entrée est inutilisable (hash non numérique, pas de `descriptions.en` lisible) : une perk inconnue n'affiche RIEN, jamais un encart vide. / EN: extracts the description of ONE raw base entry. Null if unusable: an unknown perk shows NOTHING, never an empty box.
 */
export function extraireDescription(entree: unknown): DescriptionClarity | null {
  if (!estObjet(entree)) return null;
  const hash = Number(entree.hash);
  if (!Number.isInteger(hash)) return null;
  const descriptions = estObjet(entree.descriptions) ? entree.descriptions : null;
  const lignes = descriptions ? extraireLignes(descriptions.en) : null;
  if (!lignes) return null;
  return {
    hash,
    nom: typeof entree.name === "string" && entree.name !== "" ? entree.name : undefined,
    type: typeof entree.type === "string" && entree.type !== "" ? entree.type : undefined,
    lignes,
  };
}

/**
 * FR : normalise la base brute entière (objet keyé par hash-chaîne, ou tableau d'entrées) en Map hash → description. TOLÉRANT : les entrées illisibles sont ignorées. / EN: normalizes the whole raw base (object keyed by hash-string, or array of entries) into a hash → description Map. Tolerant: unreadable entries are skipped.
 */
export function normaliserBaseClarity(brut: unknown): Map<number, DescriptionClarity> {
  const map = new Map<number, DescriptionClarity>();
  const entrees = Array.isArray(brut) ? brut : estObjet(brut) ? Object.values(brut) : [];
  for (const entree of entrees) {
    const desc = extraireDescription(entree);
    if (desc) map.set(desc.hash, desc);
  }
  return map;
}

/**
 * FR : faut-il retélécharger la base ? Oui si le cache est vide OU si la version distante (champ `descriptions` de `versions.json`) diffère du cache. Une version distante ILLISIBLE ne déclenche JAMAIS de retéléchargement (on ne supprime pas le cache sur une réponse cassée). / EN: should the base be re-downloaded? Yes if the cache is empty OR the remote version differs from the cache. An unreadable remote version NEVER triggers a download (a broken response must not wipe the cache).
 */
export function deciderTelechargement(versionDistante: unknown, versionCache: number | null): boolean {
  if (typeof versionDistante !== "number" || !Number.isFinite(versionDistante)) return false;
  if (versionCache === null) return true;
  return versionDistante !== versionCache;
}

/** FR : entrée de cache persistée (version + base brute telle quelle, pour relire après un changement de format). / EN: persisted cache entry (version + raw base as-is). */
export interface CacheClarity {
  version: number | null;
  brut: unknown;
}

export interface DepsClarity {
  /** FR : lit `versions.json` (lève en cas d'échec réseau). / EN: reads versions.json (throws on network failure). */
  lireVersions: () => Promise<unknown>;
  /** FR : lit la base `descriptions/clarity.json` (lève en cas d'échec). / EN: reads the descriptions base (throws on failure). */
  lireBase: () => Promise<unknown>;
  /** FR : lit le cache local (null si absent ; ne lève pas). / EN: reads the local cache (null if absent; does not throw). */
  lireCache: () => Promise<CacheClarity | null>;
  /** FR : écrit le cache (les erreurs sont ignorées : le cache n'est qu'une optimisation hors ligne). / EN: writes the cache (errors ignored: the cache is only an offline optimization). */
  ecrireCache: (version: number, brut: unknown) => Promise<void>;
}

export interface ResultatClarity {
  descriptions: Map<number, DescriptionClarity>;
  version: number | null;
  telecharge: boolean;
}

/**
 * FR : ORCHESTRATION du démarrage : lit le cache, lit `versions.json` (si joignable), ne retélécharge la base (~2 Mo) QUE si la version a changé, écrit alors le cache. HORS LIGNE ou réponse cassée : la dernière copie du cache sert, RIEN ne lève. / EN: startup orchestration: read cache, read versions.json (if reachable), re-download the base (~2MB) ONLY if the version changed, then write the cache. Offline or broken response: the last cached copy is used, NOTHING throws.
 */
export async function resoudreBaseClarity(dep: DepsClarity): Promise<ResultatClarity> {
  let cache: CacheClarity | null = null;
  try {
    cache = await dep.lireCache();
  } catch {
    cache = null;
  }
  const descriptionsCache = cache && cache.brut !== undefined ? normaliserBaseClarity(cache.brut) : new Map<number, DescriptionClarity>();
  const versionCache = cache && typeof cache.version === "number" && Number.isFinite(cache.version) ? cache.version : null;

  let versionDistante: unknown = null;
  try {
    const brut = await dep.lireVersions();
    versionDistante = estObjet(brut) ? brut.descriptions : undefined;
  } catch {
    versionDistante = null; // hors ligne : on garde le cache tel quel
  }

  if (!deciderTelechargement(versionDistante, versionCache)) {
    return { descriptions: descriptionsCache, version: versionCache, telecharge: false };
  }

  try {
    const brut = await dep.lireBase();
    const descriptions = normaliserBaseClarity(brut);
    if (descriptions.size === 0) throw new Error("base Clarity illisible (0 entrée)");
    const version = typeof versionDistante === "number" && Number.isFinite(versionDistante) ? versionDistante : versionCache;
    if (version !== null) {
      try {
        await dep.ecrireCache(version, brut);
      } catch {
        // cache non écrivable : la copie en mémoire de la session suffit
      }
    }
    return { descriptions, version, telecharge: true };
  } catch {
    // téléchargement impossible (hors ligne, format cassé) : la dernière copie sert
    return { descriptions: descriptionsCache, version: versionCache, telecharge: false };
  }
}

/**
 * FR : texte brut d'une description pour une INFOBULLE (`title`) : les lignes jointes par des sauts de ligne, séparateurs exclus. null si pas de description. / EN: plain text of a description for a tooltip (`title`): lines joined with newlines, separators excluded. null if no description.
 */
export function texteClarityPourInfobulle(desc: DescriptionClarity | null): string | null {
  if (!desc) return null;
  const texte = desc.lignes.filter((l) => !l.separateur && l.texte !== "").map((l) => l.texte).join("\n");
  return texte === "" ? null : texte;
}
