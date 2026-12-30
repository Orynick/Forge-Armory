// FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b2) - PRIORITÉS de l'optimiseur en mode « Atteindre des minimums » : la liste ordonnée des statistiques qui ont un minimum, manipulée par les pastilles (glisser-déposer natif, ← → au clavier). Fonctions PURES : sans mutation, sans doublon. / EN: ⚠️ ADDED - optimizer priorities in "Reach minimums" mode: the ordered list of stats that have a minimum, driven by the badges (native drag-and-drop, ← → keys). PURE functions: no mutation, no duplicates.
import type { StatKey } from "../../types/build";
import { ORDRE_STATS } from "../../data/libellesUI";

/** FR : ajoute la stat à la fin si elle n'y est pas. / EN: append if absent. */
export function ajouterPriorite(ordre: readonly StatKey[], cle: StatKey): StatKey[] {
  return ordre.includes(cle) ? [...ordre] : [...ordre, cle];
}

/** FR : retire la stat. / EN: remove. */
export function retirerPriorite(ordre: readonly StatKey[], cle: StatKey): StatKey[] {
  return ordre.filter((c) => c !== cle);
}

/** FR : déplace la stat de `delta` rangs (−1 = plus prioritaire), bornée aux extrémités ; stat absente : liste inchangée. / EN: move by delta ranks (−1 = higher priority), clamped; absent stat: unchanged list. */
export function deplacerPriorite(ordre: readonly StatKey[], cle: StatKey, delta: number): StatKey[] {
  const i = ordre.indexOf(cle);
  if (i < 0) return [...ordre];
  const j = Math.max(0, Math.min(ordre.length - 1, i + delta));
  if (j === i) return [...ordre];
  const sortie = [...ordre];
  sortie.splice(i, 1);
  sortie.splice(j, 0, cle);
  return sortie;
}

/** FR : place `cle` au rang de `cible` (glisser-déposer) ; si `cible` est absente, `cle` va à la fin. / EN: move `cle` to `cible`'s rank (drag-and-drop); if `cible` is absent, `cle` goes last. */
export function placerPriorite(ordre: readonly StatKey[], cle: StatKey, cible: StatKey): StatKey[] {
  if (!ordre.includes(cle)) return ajouterPriorite(ordre, cle);
  const j = ordre.indexOf(cible);
  const sans = ordre.filter((c) => c !== cle);
  if (j < 0) return [...sans, cle];
  return [...sans.slice(0, j), cle, ...sans.slice(j)];
}

/** FR : les SIX stats pour le moteur : d'abord `ordre`, puis les autres dans ORDRE_STATS (sans doublon). / EN: all six stats for the engine: `ordre` first, then the others in ORDRE_STATS (no duplicates). */
export function prioritesPourMoteur(ordre: readonly StatKey[]): StatKey[] {
  return [...ordre.filter((c) => (ORDRE_STATS as readonly StatKey[]).includes(c)), ...ORDRE_STATS.filter((c) => !ordre.includes(c))];
}
