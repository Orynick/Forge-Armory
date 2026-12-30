// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - état persistant et décision pure de ce qui s'ouvre au lancement.
// EN: ADDED - persistent state and pure decision of what opens at launch.

export const CLE_PRESENTATION = "forge-armory.presentation.v1";

export interface EtatPresentation {
  nePlusAfficher: boolean;
  versionVue: string | null;
}

export function lireEtatPresentation(): EtatPresentation | null {
  try {
    const brut = globalThis.localStorage?.getItem(CLE_PRESENTATION);
    if (!brut) return null;
    const valeur: unknown = JSON.parse(brut);
    if (typeof valeur !== "object" || valeur === null || Array.isArray(valeur)) return null;
    const etat = valeur as Record<string, unknown>;
    if (typeof etat.nePlusAfficher !== "boolean") return null;
    if (typeof etat.versionVue !== "string" && etat.versionVue !== null) return null;
    return { nePlusAfficher: etat.nePlusAfficher, versionVue: etat.versionVue };
  } catch {
    return null;
  }
}

export function ecrireEtatPresentation(e: EtatPresentation): void {
  try {
    globalThis.localStorage?.setItem(CLE_PRESENTATION, JSON.stringify(e));
  } catch {
    // FR : stockage plein ou refusé : la présentation reste utilisable en mémoire. / EN: full or denied storage: the presentation still works in memory.
  }
}

export function versionCourte(v: string): string {
  return v.split("-")[0];
}

export type AffichageLancement = "presentation" | "nouveautes" | "rien";

export function quoiAfficher(etat: EtatPresentation | null, versionApp: string, dejaUtilisateur: boolean, aDesNouveautes: boolean): AffichageLancement {
  if (etat === null) {
    if (!dejaUtilisateur) return "presentation";
    return aDesNouveautes ? "nouveautes" : "rien";
  }
  if (!etat.nePlusAfficher) return "presentation";
  if (etat.versionVue !== versionCourte(versionApp) && aDesNouveautes) return "nouveautes";
  return "rien";
}

export function estDejaUtilisateur(stockage?: Storage): boolean {
  try {
    const cible = stockage ?? globalThis.localStorage;
    if (!cible) return false;
    for (let i = 0; i < cible.length; i += 1) {
      const cle = cible.key(i);
      if (cle && cle !== CLE_PRESENTATION && (cle.startsWith("forge-armory") || cle.startsWith("d2-build-analyzer"))) return true;
    }
  } catch {
    return false;
  }
  return false;
}
