// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B6.1) - ADRESSES : une adresse par vue. Fonctions PURES :
// `cheminDeVue(vue, rubrique?)` et `vueDeChemin(chemin)` (table exacte de la spec §3 B6.1), plus le
// retour après connexion (B6.3) : clé sessionStorage `forge-armory.retour-connexion.v1` et filtre de
// sécurité (chemin INTERNE uniquement : commence par « / », pas « // », ni « : » ni « \ », et reconnu
// par la table ; sinon « / » — jamais d'URL complète ni de redirection externe).
// EN: ⚠️ ADDED - one address per view. PURE functions: `cheminDeVue(vue, rubrique?)` and
// `vueDeChemin(chemin)` (exact table from spec §3 B6.1), plus the post-login return (B6.3):
// sessionStorage key + security filter (INTERNAL path only; otherwise "/").
import type { VueApp } from "../components/SelecteurVues";
import type { RubriqueCompte } from "../components/PageCompte";

export interface VueEtRubrique {
  vue: VueApp;
  rubrique?: RubriqueCompte;
}

// FR : table EXACTE de la spec §3 B6.1. « /compte » seul mène à la rubrique Carrière. / EN: exact table.
const TABLE: { chemin: string; vue: VueApp; rubrique?: RubriqueCompte }[] = [
  { chemin: "/", vue: "analyseur" },
  { chemin: "/load-outs", vue: "loadouts" },
  { chemin: "/forge", vue: "forge" },
  { chemin: "/legendarium", vue: "bibliotheque" },
  { chemin: "/compte", vue: "compte", rubrique: "carriere" },
  { chemin: "/compte/carriere", vue: "compte", rubrique: "carriere" },
  { chemin: "/compte/accomplissements", vue: "compte", rubrique: "accomplissements" },
  { chemin: "/compte/connexion", vue: "compte", rubrique: "connexion" },
  { chemin: "/optimiseur", vue: "optimiseur" },
];

/** FR : chemin de la vue (valeurs legacy « carriere »/« accomplissements » → rubrique de Compte). / EN: path of the view (legacy values → Account rubric). */
export function cheminDeVue(vue: VueApp, rubrique?: RubriqueCompte): string {
  if (vue === "carriere") return "/compte/carriere";
  if (vue === "accomplissements") return "/compte/accomplissements";
  if (vue === "compte") return `/compte/${rubrique ?? "carriere"}`;
  return TABLE.find((e) => e.vue === vue)?.chemin ?? "/";
}

function normaliserChemin(chemin: string): string {
  return chemin.length > 1 && chemin.endsWith("/") ? chemin.slice(0, -1) : chemin;
}

/** FR : vue (et rubrique) d'un chemin ; chemin inconnu → « / » (vue analyseur). / EN: view (and rubric) of a path; unknown path → "/". */
export function vueDeChemin(chemin: string): VueEtRubrique {
  const trouve = TABLE.find((e) => e.chemin === normaliserChemin(chemin));
  if (!trouve) return { vue: "analyseur" };
  return trouve.rubrique ? { vue: trouve.vue, rubrique: trouve.rubrique } : { vue: trouve.vue };
}

/** FR : le chemin figure-t-il DANS la table (requis pour le retour après connexion, B6.3). / EN: is the path in the table (required for the post-login return). */
export function estCheminConnu(chemin: string): boolean {
  return TABLE.some((e) => e.chemin === normaliserChemin(chemin));
}

// ---------- B6.3 : retour après connexion (site uniquement) ----------

// FR : ⚠️ AJOUT (15/12/2026, lot B, B6.3) - clé NOUVELLE (Article X), sessionStorage (Article X : aucune clé existante touchée). / EN: NEW key (Article X), sessionStorage.
export const CLE_RETOUR_CONNEXION = "forge-armory.retour-connexion.v1";

/** FR : n'accepte qu'un chemin INTERNE connu : commence par « / », pas « // », ni « : » ni « \ », et dans la table. Sinon « / ». / EN: only a known INTERNAL path: starts with "/", not "//", no ":" or "\\", and in the table. Else "/". */
export function cheminRetourSecurise(brut: string | null): string {
  if (typeof brut !== "string" || brut.length === 0) return "/";
  if (!brut.startsWith("/") || brut.startsWith("//")) return "/";
  if (brut.includes(":") || brut.includes("\\")) return "/";
  return estCheminConnu(brut) ? brut : "/";
}

/** FR : écrit le chemin courant juste avant de partir chez Bungie (web seulement). / EN: writes the current path just before leaving for Bungie (web only). */
export function memoriserCheminRetour(chemin: string): void {
  try {
    sessionStorage.setItem(CLE_RETOUR_CONNEXION, chemin);
  } catch { /* stockage indisponible : l'appli continue sans retour mémorisé */ }
}

/** FR : efface la clé (après lecture, ou sur échec de connexion). / EN: clears the key (after reading, or on login failure). */
export function effacerCheminRetour(): void {
  try {
    sessionStorage.removeItem(CLE_RETOUR_CONNEXION);
  } catch { /* idem */ }
}

/** FR : lit la clé, L'EFFACE, et renvoie le chemin sécurisé (« / » si absent/invalide). / EN: reads the key, REMOVES it, and returns the secured path ("/" if absent/invalid). */
export function preleverCheminRetour(): string {
  let brut: string | null = null;
  try {
    brut = sessionStorage.getItem(CLE_RETOUR_CONNEXION);
  } catch {
    brut = null;
  }
  effacerCheminRetour();
  return cheminRetourSecurise(brut);
}
