// FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b2) - SUITE du module pur `src/lib/forge/prioritesOptimiseur.ts` (ajout / retrait / déplacement borné / placement glisser-déposer / moteur à six stats, et PAS de mutation de l'entrée). / EN: ⚠️ ADDED - test suite of the pure module `prioritesOptimiseur.ts`.
import { ajouterPriorite, deplacerPriorite, placerPriorite, prioritesPourMoteur, retirerPriorite } from "../../src/lib/forge/prioritesOptimiseur";
import { ORDRE_STATS } from "../../src/data/libellesUI";
import type { StatKey } from "../../src/types/build";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };
const egal = (a: readonly StatKey[], b: readonly StatKey[]) => a.length === b.length && a.every((x, i) => x === b[i]);

const A: StatKey[] = ["sante", "grenade", "arme"];
ok("ajouterPriorite : ajoute à la fin", egal(ajouterPriorite(A, "super"), ["sante", "grenade", "arme", "super"]));
ok("ajouterPriorite : stat déjà présente → rien ne change", egal(ajouterPriorite(A, "grenade"), A));
ok("retirerPriorite : retire", egal(retirerPriorite(A, "grenade"), ["sante", "arme"]));
ok("retirerPriorite : stat absente → inchangé", egal(retirerPriorite(A, "melee"), A));
ok("deplacerPriorite vers le haut (−1)", egal(deplacerPriorite(A, "arme", -1), ["sante", "arme", "grenade"]));
ok("deplacerPriorite vers le bas (+1)", egal(deplacerPriorite(A, "sante", 1), ["grenade", "sante", "arme"]));
ok("deplacerPriorite bornée en haut (première, −1 → inchangé)", egal(deplacerPriorite(A, "sante", -1), A));
ok("deplacerPriorite bornée en bas (dernière, +1 → inchangé)", egal(deplacerPriorite(A, "arme", 1), A));
ok("deplacerPriorite : stat absente → inchangé", egal(deplacerPriorite(A, "melee", 1), A));
ok("placerPriorite vers l'avant (arme sur sante)", egal(placerPriorite(A, "arme", "sante"), ["arme", "sante", "grenade"]));
ok("placerPriorite vers l'arrière (sante sur arme)", egal(placerPriorite(A, "sante", "arme"), ["grenade", "arme", "sante"]));
ok("placerPriorite : cible absente → la stat va à la fin", egal(placerPriorite(A, "sante", "melee"), ["grenade", "arme", "sante"]));
ok("placerPriorite : stat absente de l'ordre → ajoutée à la fin", egal(placerPriorite(A, "melee", "sante"), ["sante", "grenade", "arme", "melee"]));
ok("prioritesPourMoteur avec [] : les six stats dans ORDRE_STATS", egal(prioritesPourMoteur([]), [...ORDRE_STATS]));
ok("prioritesPourMoteur avec 1 stat", egal(prioritesPourMoteur(["arme"]), ["arme", "sante", "melee", "grenade", "super", "classe"]));
ok("prioritesPourMoteur avec les 6 stats : l'ordre choisi, sans doublon", egal(prioritesPourMoteur(["arme", "sante", "melee", "grenade", "super", "classe"]), ["arme", "sante", "melee", "grenade", "super", "classe"]));
ok("prioritesPourMoteur avec 3 stats : d'abord l'ordre, puis les autres dans ORDRE_STATS, 6 au total sans doublon", egal(prioritesPourMoteur(A), ["sante", "grenade", "arme", "melee", "super", "classe"]) && prioritesPourMoteur(A).length === 6 && new Set(prioritesPourMoteur(A)).size === 6);
{
  const entree: StatKey[] = ["sante", "grenade"];
  const fige = [...entree];
  ajouterPriorite(entree, "arme"); retirerPriorite(entree, "sante"); deplacerPriorite(entree, "grenade", 1); placerPriorite(entree, "grenade", "sante"); prioritesPourMoteur(entree);
  ok("pas de mutation de l'entrée par les cinq fonctions", egal(entree, fige));
}
console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
