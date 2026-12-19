// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B6.2) - BROUILLON DE « MON BUILD » : le build en cours
// (simulations comprises — c'est un travail en cours local) est écrit dans localStorage 500 ms après
// le DERNIER changement (anti-rebond : une seule écriture après une rafale), relu au démarrage
// (sinon `demoBuild`), et effacé par « Réinitialiser Mon Build ». Clé NOUVELLE (Article X) ; le brouillon
// n'entre dans AUCUN export, enregistrement ni partage (ils lisent `monBuild` comme avant, Article X).
// Toutes les lectures/écritures sont dans des try/catch : stockage plein ou interdit → l'appli continue.
// JSON invalide ou forme inattendue → `demoBuild` ET la clé abîmée est effacée, sans erreur visible.
// EN: ⚠️ ADDED - "MY BUILD" DRAFT: the current build (simulations included) is written to localStorage
// 500 ms after the LAST change (debounce), reloaded at startup (else `demoBuild`), and cleared by
// "Reset My Build". NEW key (Article X); the draft never enters any export/save/share. All reads/writes
// in try/catch; invalid JSON or unexpected shape → `demoBuild` and the broken key is removed, silently.
import { demoBuild } from "../data/demoBuild";
import type { BuildDraft } from "../types/build";

// FR : ⚠️ AJOUT (15/12/2026, lot B, B6.2) - clé NOUVELLE (Article X : aucune clé existante renommée, lue autrement ou supprimée). / EN: NEW key (Article X).
export const CLE_BROUILLON_MON_BUILD = "forge-armory.brouillon-mon-build.v1";

/** FR : délai anti-rebond de l'écriture du brouillon. / EN: debounce delay of the draft write. */
export const DELAI_ANTI_REBOND_MS = 500;

/** FR : forme attendue d'un brouillon (vérification de surface, pas une validation métier du build). / EN: expected shape of a draft. */
export function estBrouillonValide(v: unknown): v is BuildDraft {
  if (typeof v !== "object" || v === null) return false;
  const b = v as Record<string, unknown>;
  if (typeof b.id !== "string" || typeof b.nom !== "string") return false;
  if (typeof b.subclass !== "object" || b.subclass === null) return false;
  if (typeof b.artifact !== "object" || b.artifact === null) return false;
  return Array.isArray(b.armes) && Array.isArray(b.armure);
}

/** FR : brouillon relu au démarrage ; absent → `demoBuild` ; JSON invalide ou forme inattendue → `demoBuild` + clé effacée. / EN: draft read at startup; absent → `demoBuild`; invalid JSON or shape → `demoBuild` + key removed. */
export function lireBrouillonMonBuild(): BuildDraft {
  let brut: string | null = null;
  try {
    brut = localStorage.getItem(CLE_BROUILLON_MON_BUILD);
  } catch {
    return structuredClone(demoBuild);   // stockage interdit : l'appli continue avec le build de démo
  }
  if (brut === null) return structuredClone(demoBuild);
  try {
    const parse: unknown = JSON.parse(brut);
    if (estBrouillonValide(parse)) return parse;
  } catch { /* JSON invalide : on efface la clé ci-dessous */ }
  try {
    localStorage.removeItem(CLE_BROUILLON_MON_BUILD);   // clé abîmée effacée, sans erreur visible
  } catch { /* stockage plein/interdit : l'appli continue */ }
  return structuredClone(demoBuild);
}

/** FR : écrit le brouillon TEL QUEL (simulations comprises). / EN: writes the draft AS IS (simulations included). */
export function ecrireBrouillonMonBuild(build: BuildDraft): void {
  try {
    localStorage.setItem(CLE_BROUILLON_MON_BUILD, JSON.stringify(build));
  } catch { /* stockage plein/interdit : l'appli continue sans brouillon */ }
}

/** FR : efface la clé (« Réinitialiser Mon Build »). / EN: clears the key ("Reset My Build"). */
export function effacerBrouillonMonBuild(): void {
  try {
    localStorage.removeItem(CLE_BROUILLON_MON_BUILD);
  } catch { /* idem */ }
}

/** FR : programme UNE écriture après `delaiMs` ; renvoie la fonction d'annulation (anti-rebond : chaque nouvel appel annule le précédent). / EN: schedules ONE write after `delaiMs`; returns the cancel function (debounce). */
export function programmerEcritureAntiRebond(build: BuildDraft, delaiMs: number = DELAI_ANTI_REBOND_MS): () => void {
  const minuteur = setTimeout(() => ecrireBrouillonMonBuild(build), delaiMs);
  return () => clearTimeout(minuteur);
}
