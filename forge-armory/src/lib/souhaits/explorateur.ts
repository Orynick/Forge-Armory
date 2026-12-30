// FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-5b) - aides PURES de la vue Souhaits sur l'explorateur des armes (spec §2.5 case 18) : conversion des souhaits en « armes explorables » (données du catalogue quand le modèle y est, sinon ce que le souhait sait, figé à l'ajout) et regroupement par section en GARDANT l'ordre de `classerSouhaits`, avec masquage des sections vides quand un filtre est actif. / EN: ⚠️ ADDED - PURE helpers for the Wishlist view on the weapon explorer: wishes → explorable weapons (catalogue data when the model is in it, else what the wish froze at add time) and section grouping keeping `classerSouhaits` order, hiding empty sections when a filter is active.
import type { ArmeCatalogue } from "../manifest/catalogueArmes";
import type { ArmeExplorable } from "../forge/explorateurArmes";
import { classerSouhaits, type CategorieArme, type Souhait } from "./stockage";

/** FR : une section de la vue Souhaits (même forme que `classerSouhaits`). / EN: one Wishlist section (same shape as `classerSouhaits`). */
export interface SectionSouhaits { categorie: CategorieArme; libelle: string; souhaits: Souhait[] }

/**
 * FR : les souhaits tels que l'explorateur des armes les voit. Un souhait dont le modèle est DANS le catalogue emprunte nom, type, emplacement, rareté, élément et archétype au catalogue ; un souhait ABSENT du catalogue reste dans la liste avec ce qu'il sait (nom et catégorie figés), `slot` replié sur la catégorie — les champs absents ne sont jamais écartés par un réglage neutre. `cle` = l'id du souhait (les sections filtrent sur cet id). / EN: wishes as the weapon explorer sees them. A wish whose model is IN the catalogue borrows name, type, slot, rarity, element and archetype from it; a wish ABSENT from the catalogue stays in the list with what it knows (frozen name and category), `slot` falling back to the category — absent fields are never filtered out by a neutral setting. `cle` = the wish id (sections filter on this id).
 */
export function souhaitsVersExplorables(
  souhaits: readonly Souhait[],
  catalogueParHash: ReadonlyMap<number, ArmeCatalogue>,
  nomsAnglaisParHash?: ReadonlyMap<number, string>,
): ArmeExplorable[] {
  return souhaits.map((s) => {
    const a = catalogueParHash.get(s.hashArme);
    return {
      cle: s.id,
      hash: s.hashArme,
      nom: a?.nom ?? s.nomArme,
      nomAnglais: nomsAnglaisParHash?.get(s.hashArme),
      type: a?.type,
      slot: a?.slot ?? s.categorie,
      rarete: a?.rarete,
      element: a?.element ?? null,
      archetype: a?.armature,
    };
  });
}

/**
 * FR : les sections à afficher. `clesActives === null` (aucun filtre actif) : `classerSouhaits` tel quel, l'écran de repos est identique à avant. Sinon : on ne garde que les souhaits dont l'id passe, DANS L'ORDRE de `classerSouhaits` (pas l'ordre alphabétique de l'explorateur), et une section vide est masquée. / EN: the sections to show. `clesActives === null` (no active filter): `classerSouhaits` as-is, the resting screen is identical to before. Otherwise: only wishes whose id passes, IN `classerSouhaits` order (not the explorer's alphabetical one), and an empty section is hidden.
 */
export function filtrerSections(souhaits: readonly Souhait[], clesActives: ReadonlySet<string> | null): SectionSouhaits[] {
  if (clesActives === null) return classerSouhaits([...souhaits]);
  return classerSouhaits(souhaits.filter((s) => clesActives.has(s.id)));
}
