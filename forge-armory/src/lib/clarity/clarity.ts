// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, LOT 4) - CÂBLAGE NAVIGATEUR de la base Clarity : fetch de `versions.json` puis de la base (~2 Mo) seulement si la version a changé, cache persistant dans IndexedDB (magasin « clarity »), copie en mémoire pour la lecture synchrone pendant le rendu. HORS LIGNE : la dernière copie du cache sert. RIEN ne lève jamais : si Clarity change son format ou ses conditions, les encarts disparaissent sans casser le reste (lecture tolérante, spec §7). Appelé UNE fois au démarrage (`main.tsx`).
//    Conditions d'usage de Clarity (https://d2clarity.com/partnerships) : crédit « Clarity » visible + lien vers d2clarity.com + lien vers leur Discord (signalement) + contenu non modifié, affiché tel quel — rendus par le composant `DescriptionClarity`. Tant que la base d'utilisateurs potentiels ne dépasse pas 150, aucun partenariat n'est requis (décision utilisateur 30/11/2026 : lot 4 dans l'appli web dès le premier jet, crédit conforme).
// EN: browser wiring of the Clarity database: fetch versions.json then the base (~2MB) only when the version changed, persistent IndexedDB cache ("clarity" store), in-memory copy for synchronous reads during render. Offline: the last cached copy is used. Nothing ever throws. Called ONCE at startup (main.tsx).
import {
  CLE_CACHE_CLARITY,
  URL_DESCRIPTIONS_CLARITY,
  URL_VERSIONS_CLARITY,
  resoudreBaseClarity,
  type CacheClarity,
  type DescriptionClarity,
} from "./baseClarity";
import { ouvrirDB } from "../manifest/db";

let descriptions = new Map<number, DescriptionClarity>();
let version: number | null = null;
let demarrageLance = false;
const abonnes = new Set<() => void>();

function notifier(): void {
  for (const cb of abonnes) cb();
}

/** FR : abonnement aux changements de la base en mémoire (chargement initial, nouvelle version) ; renvoie la désinscription. / EN: subscribe to in-memory base changes; returns the unsubscribe. */
export function sAbonnerClarity(cb: () => void): () => void {
  abonnes.add(cb);
  return () => {
    abonnes.delete(cb);
  };
}

/** FR : lecture SYNCHRONE d'une description par hash de perk (null si inconnue). / EN: synchronous read of a description by perk hash (null if unknown). */
export function obtenirDescriptionClarity(hash: number): DescriptionClarity | null {
  return descriptions.get(hash) ?? null;
}

/** FR : version de la base Clarity actuellement en mémoire (null si jamais chargée). / EN: version of the Clarity base currently in memory (null if never loaded). */
export function versionClarityChargee(): number | null {
  return version;
}

// FR : ⚠️ RETIRÉ (19/12/2026, lot C1, C1-1, relecture PR #121, Article VIII) - `texteClarityPourHash` (texte brut d'une description pour le `title` des puces) n'a plus aucun appel depuis le retrait de la prop `texteClarity` de `ColonnesPerks` : les puces ont l'infobulle de perk (`InfobullePerk`), qui lit la base via `obtenirDescriptionClarity`. / EN: ⚠️ REMOVED - `texteClarityPourHash` had no caller left since the `texteClarity` prop removal: chips have the perk tooltip (`InfobullePerk`), which reads the base via `obtenirDescriptionClarity`.

async function lireCacheIdb(): Promise<CacheClarity | null> {
  try {
    const db = await ouvrirDB();
    const entree = (await db.get("clarity", CLE_CACHE_CLARITY)) as { version?: unknown; brut?: unknown } | undefined;
    if (!entree || typeof entree !== "object") return null;
    return {
      version: typeof entree.version === "number" && Number.isFinite(entree.version) ? entree.version : null,
      brut: entree.brut,
    };
  } catch {
    return null;
  }
}

async function ecrireCacheIdb(v: number, brut: unknown): Promise<void> {
  const db = await ouvrirDB();
  await db.put("clarity", { version: v, brut }, CLE_CACHE_CLARITY);
}

async function lireJson(url: string): Promise<unknown> {
  const reponse = await fetch(url);
  if (!reponse.ok) throw new Error(`Clarity ${url} : HTTP ${reponse.status}`);
  return reponse.json();
}

/**
 * FR : démarrage de la base Clarity (appelé une fois au lancement de l'appli, sans attendre) : remplit la copie mémoire depuis le cache, puis vérifie `versions.json` et ne retélécharge la base que si elle a changé. Ne lève JAMAIS. / EN: starts the Clarity base (called once at app startup, not awaited): fills the in-memory copy from the cache, then checks versions.json and re-downloads the base only if it changed. Never throws.
 */
export async function demarrerClarity(): Promise<void> {
  if (demarrageLance) return;
  demarrageLance = true;
  try {
    const res = await resoudreBaseClarity({
      lireVersions: () => lireJson(URL_VERSIONS_CLARITY),
      lireBase: () => lireJson(URL_DESCRIPTIONS_CLARITY),
      lireCache: lireCacheIdb,
      ecrireCache: ecrireCacheIdb,
    });
    descriptions = res.descriptions;
    version = res.version;
  } catch {
    // tolérant : sans base Clarity, l'appli fonctionne normalement, les encarts sont absents
  }
  notifier();
}
