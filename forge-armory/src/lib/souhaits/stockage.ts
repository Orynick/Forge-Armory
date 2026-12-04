// FR : ⚠️ AJOUT (02/12/2026, chantier draft-souhaits, TODO §29, spec SPEC-SOUHAITS-2026-12-02 VALIDÉE) - SOCLE « Souhaits » : liste d'armes qu'on souhaite obtenir (perks visées par colonne + type de pièce maîtresse), persistée en localStorage sur le modèle des loadouts (clé dédiée, événement de modification, export/import JSON site ↔ appli installée). Contient AUSSI le MOTEUR DE RAPPROCHEMENT avec l'inventaire (spec §3.6) : badge par perk (« je l'ai quelque part ») et badge « ★ exemplaire complet » (UN SEUL et même exemplaire avec toutes les perks visées — deux demi-exemplaires ≠ un complet), le badge complet désignant l'EMPLACEMENT de l'exemplaire (décision utilisateur : le badge s'affiche sur l'exemplaire concerné). Logique 100 % PURE et testable : le stockage et l'inventaire sont injectables.
// EN: "Souhaits" (wishlist) core: localStorage-backed weapon wishlist + the inventory-matching engine (per-perk badge, single-instance complete badge). Pure logic, injectable storage.

/** FR : catégorie d'arme (l'ordre d'affichage est celui du tableau : cinétiques → énergétiques → lourdes, décision utilisateur). / EN: weapon slot; array order = display order. */
export const CATEGORIES_ARME = ["cinetique", "energie", "lourde"] as const;
export type CategorieArme = (typeof CATEGORIES_ARME)[number];

export const LIBELLES_CATEGORIE: Record<CategorieArme, string> = {
  cinetique: "Armes cinétiques",
  energie: "Armes énergétiques",
  lourde: "Armes lourdes",
};

/** FR : un souhait d'arme. Les perks visées sont UN hash par colonne de prise (socketIndex → hash) ; la pièce maîtresse est une INFO AFFICHÉE, elle n'entre PAS dans le badge complet (décision du 02/12 : les perks seules suffisent). / EN: one wished weapon: one perk hash per socket column; masterwork is display-only. */
export interface Souhait {
  id: string;
  /** FR : hash du MODÈLE d'arme (itemHash), pas d'un exemplaire. / EN: weapon model hash. */
  hashArme: number;
  /** FR : nom affiché, FIGÉ à l'ajout (comme le pseudo d'un loadout : pas de dépendance au Manifest pour relire la liste). / EN: display name, frozen at add time. */
  nomArme: string;
  /** FR : catégorie, FIGÉE à l'ajout (le classement de la liste n'exige pas le Manifest). / EN: slot, frozen at add time. */
  categorie: CategorieArme;
  /** FR : perks visées : socketIndex → hash du perk. / EN: wished perks: socketIndex → perk hash. */
  perksVisées: Record<number, number>;
  /** FR : type de pièce maîtresse souhaité (libellé) — info affichée, hors badge. / EN: wished masterwork (label), display-only. */
  pièceMaîtresse?: string;
  ajouteLe: string;
}

/** FR : un exemplaire possédé, vu par le moteur de rapprochement (tiré de l'agrégat d'inventaire : GearPiece du même itemHash). / EN: an owned instance as seen by the matcher. */
export interface ExemplairePossede {
  /** FR : perks de l'exemplaire, par colonne (socketIndex → hash). / EN: instance perks by socket column. */
  perksParColonne: Record<number, number>;
  /** FR : où est l'exemplaire (emplacement affiché sur la carte : « sur <personnage> », « au Coffre »…). / EN: where the instance is. */
  emplacement: string;
}

/** FR : résultat du rapprochement d'UN souhait avec les exemplaires possédés. / EN: matching result for one wish. */
export interface Rapprochement {
  /** FR : pour CHAQUE colonne visée : vrai si AU MOINS UN exemplaire porte ce perk (« cette perk, je l'ai quelque part » — tous exemplaires confondus). / EN: per wished column: true if any instance has the perk. */
  perksTrouvées: Record<number, boolean>;
  /** FR : emplacement du SEUL et MÊME exemplaire qui porte TOUTES les perks visées (null : aucun). Deux demi-exemplaires ≠ un complet (spec §3.6.3). / EN: location of the ONE instance with ALL wished perks, else null. */
  exemplaireComplet: string | null;
}

export const CLE_STOCKAGE = "forge-armory.souhaits.v1";
export const EVENEMENT_SOUHAITS_MODIFIES = "forge-armory-souhaits-modifies";

interface StockageSimple {
  getItem(cle: string): string | null;
  setItem(cle: string, valeur: string): void;
  removeItem(cle: string): void;
}

function stockageParDefaut(): StockageSimple | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

function emettre() {
  try {
    window.dispatchEvent(new Event(EVENEMENT_SOUHAITS_MODIFIES));
  } catch {
    /* FR : sans window (tests) : rien. / EN: no window (tests): skip. */
  }
}

/** FR : liste des souhaits ([] si rien/illisible — jamais d'exception). / EN: the wish list ([] on error). */
export function listerSouhaits(storage: StockageSimple | null = stockageParDefaut()): Souhait[] {
  if (!storage) return [];
  try {
    const brut = storage.getItem(CLE_STOCKAGE);
    if (!brut) return [];
    const data = JSON.parse(brut) as { version?: number; souhaits?: Souhait[] };
    if (data.version !== 1 || !Array.isArray(data.souhaits)) return [];
    return data.souhaits.filter((s) => typeof s?.hashArme === "number" && typeof s?.nomArme === "string" && typeof s?.categorie === "string" && s.perksVisées && typeof s.perksVisées === "object");
  } catch {
    return [];
  }
}

function ecrire(souhaits: Souhait[], storage: StockageSimple | null) {
  if (!storage) return { ok: false as const, erreur: "stockage indisponible" };
  try {
    storage.setItem(CLE_STOCKAGE, JSON.stringify({ version: 1, souhaits }));
    emettre();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, erreur: (e as Error).message };
  }
}

function nouvelId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `souhait-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

/**
 * FR : ⚠️f CHANGÉ (02/12/2026, retour d'aperçu de l'utilisateur) - deux rolls sont-ils IDENTIQUES ? La vérif de doublon se fait PAR ROLL : la MÊME arme peut être souhaitée PLUSIEURS FOIS si les perks visées diffèrent (un roll PvP + un roll PvE) ; seul le même modèle + le même roll est refusé.
 * EN: two rolls equal? Duplicates are per ROLL (same model + same perks); the same weapon may appear several times with different target perks.
 */
export function memesPerks(a: Record<number, number>, b: Record<number, number>): boolean {
  const clesA = Object.keys(a).sort(), clesB = Object.keys(b).sort();
  return clesA.length === clesB.length && clesA.every((c, i) => clesB[i] === c && a[Number(c)] === b[Number(clesB[i])]);
}

/** FR : ajoute un souhait — REFUS seulement si le MÊME MODÈLE y est déjà avec EXACTEMENT le même roll (décision du 02/12 : même arme + rolls différents = autorisé, ex. PvP + PvE). / EN: adds a wish; refuses only the exact same roll of the same model. */
export function ajouterSouhait(infos: Omit<Souhait, "id" | "ajouteLe">, storage: StockageSimple | null = stockageParDefaut()): { ok: boolean; erreur?: string } {
  const souhaits = listerSouhaits(storage);
  if (souhaits.some((s) => s.hashArme === infos.hashArme && memesPerks(s.perksVisées, infos.perksVisées))) return { ok: false, erreur: "Cette arme est déjà dans vos Souhaits avec exactement ce roll." };
  return ecrire([...souhaits, { ...infos, id: nouvelId(), ajouteLe: new Date().toISOString() }], storage);
}

/** FR : remplace les infos d'un souhait existant (perks visées, pièce maîtresse…). / EN: updates an existing wish. */
export function modifierSouhait(id: string, infos: Partial<Omit<Souhait, "id" | "ajouteLe">>, storage: StockageSimple | null = stockageParDefaut()): { ok: boolean; erreur?: string } {
  const souhaits = listerSouhaits(storage);
  const i = souhaits.findIndex((s) => s.id === id);
  if (i < 0) return { ok: false, erreur: "Souhait introuvable." };
  const copie = [...souhaits];
  copie[i] = { ...copie[i], ...infos };
  return ecrire(copie, storage);
}

/** FR : retire un souhait. / EN: removes a wish. */
export function supprimerSouhait(id: string, storage: StockageSimple | null = stockageParDefaut()): { ok: boolean; erreur?: string } {
  const souhaits = listerSouhaits(storage);
  if (!souhaits.some((s) => s.id === id)) return { ok: false, erreur: "Souhait introuvable." };
  return ecrire(souhaits.filter((s) => s.id !== id), storage);
}

/** FR : classe les souhaits par catégorie dans l'ordre cinétiques → énergétiques → lourdes (spéc §3.2) ; une catégorie absente n'apparaît pas ; une catégorie inconnue (données anciennes) est rejetée sans planter. / EN: groups wishes by slot in display order. */
export function classerSouhaits(souhaits: Souhait[]): { categorie: CategorieArme; libelle: string; souhaits: Souhait[] }[] {
  return CATEGORIES_ARME.map((categorie) => ({
    categorie,
    libelle: LIBELLES_CATEGORIE[categorie],
    souhaits: souhaits.filter((s) => s.categorie === categorie),
  })).filter((g) => g.souhaits.length > 0);
}

// ---------------------------------------------------------------------------
// Moteur de rapprochement (spec §3.6 — badges de correspondance)
// ---------------------------------------------------------------------------

/** FR : rapproche UN souhait avec les exemplaires possédés du même modèle (personnages + Coffre). AUCUN exemplaire → aucun badge (jamais de faux « obtenue », même prudence que la Collection). / EN: matches one wish against owned instances. */
export function rapprocherInventaire(souhait: Souhait, exemplaires: ExemplairePossede[]): Rapprochement {
  const colonnes = Object.keys(souhait.perksVisées).map(Number).sort((a, b) => a - b);
  const perksTrouvées: Record<number, boolean> = {};
  let exemplaireComplet: string | null = null;

  for (const colonne of colonnes) {
    perksTrouvées[colonne] = exemplaires.some((ex) => ex.perksParColonne[colonne] === souhait.perksVisées[colonne]);
  }
  // FR : le badge complet exige UN SEUL et même exemplaire avec TOUTES les perks (deux demi-exemplaires ≠ un complet). / EN: complete = ONE instance with ALL wished perks.
  for (const ex of exemplaires) {
    if (colonnes.every((colonne) => ex.perksParColonne[colonne] === souhait.perksVisées[colonne])) {
      exemplaireComplet = ex.emplacement;
      break;
    }
  }
  return { perksTrouvées, exemplaireComplet };
}

/** FR : résumé de possession d'un modèle : liste des emplacements des exemplaires (« sur Titan », « au Coffre »…), SANS doublon, dans l'ordre de lecture ; [] = jamais obtenue. Sert à la ligne de possession de la carte (spec §3.6.2 : la ligne LISTE les exemplaires et porte le ★ sur le complet). / EN: distinct instance locations for the card's possession line. */
export function emplacementsPossedes(exemplaires: ExemplairePossede[]): string[] {
  const vus: string[] = [];
  for (const ex of exemplaires) {
    if (!vus.includes(ex.emplacement)) vus.push(ex.emplacement);
  }
  return vus;
}

/** FR : ⚠️f AJOUT (02/12/2026, lot 3 partie 2) - perks ÉQUIPÉES d'un exemplaire, en socketIndex → hash : sert à PRÉREMPLIR les perks visées d'un souhait depuis le roll inspecté (fiche Détails d'une arme possédée). Un modèle non possédé (pas d'exemplaire) donne {} : le souhait part vide, ses perks se règlent ensuite dans l'onglet. / EN: an instance's equipped perks, to prefill a wish's target roll. */
export function perksEquipéesParColonne(piece: { perksParColonne?: Array<{ socketIndex: number; hash: number }> }): Record<number, number> {
  return Object.fromEntries((piece.perksParColonne ?? []).map((p) => [p.socketIndex, p.hash]));
}

// ---------------------------------------------------------------------------
// Export / import JSON (même esprit que les loadouts : conservation d'une copie)
// ---------------------------------------------------------------------------

/** FR : sérialise les souhaits en JSON de sauvegarde (versionné). / EN: wish-list backup JSON. */
export function exporterSouhaits(souhaits: Souhait[]): string {
  return JSON.stringify({ version: 1, genere: new Date().toISOString(), souhaitePar: "Forge Armory", souhaits }, null, 2);
}

/** FR : importe un JSON de souhaits (remplace TOUTE la liste — sauvegarde/restauration) ; entrée invalide ou version inconnue = refus, rien n'est écrit. / EN: imports a wishes backup (replaces the whole list); invalid input changes nothing. */
export function importerSouhaits(texte: string, storage: StockageSimple | null = stockageParDefaut()): { ok: boolean; erreur?: string; imports?: number } {
  let data: { version?: number; souhaits?: Souhait[] };
  try {
    data = JSON.parse(texte);
  } catch {
    return { ok: false, erreur: "Fichier illisible : ce n\u2019est pas un JSON valide." };
  }
  if (data.version !== 1 || !Array.isArray(data.souhaits)) return { ok: false, erreur: "Fichier de souhaits inconnu (version non gérée)." };
  const valides = data.souhaits.filter((s) => typeof s?.hashArme === "number" && typeof s?.nomArme === "string" && s?.perksVisées && typeof s.categorie === "string");
  if (valides.length === 0) return { ok: false, erreur: "Aucun souhait valide dans le fichier." };
  const resultat = ecrire(valides, storage);
  return resultat.ok ? { ok: true, imports: valides.length } : { ok: false, erreur: resultat.erreur };
}
