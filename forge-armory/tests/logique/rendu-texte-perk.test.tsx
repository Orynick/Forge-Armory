// FR : ⚠️ AJOUT (14/12/2026, lot A, A13.3) - test du rendu des textes de perks d'artefact (`rendreTextePerk`, `src/components/RenduTextePerk.tsx`) : paramètre facultatif `urlElement` (icône officielle Bungie de l'élément, même rendu que les cartes d'armes), comportement d'avant quand il est absent, jeton `[icone arc]` = l'arme et non l'élément (urlElement jamais appelé), Prismatique sans icône officielle (dessin conservé), cohérence des données ARTEFACTS. Rendu statique par `renderToStaticMarkup`, comme `legendarium-page.test.tsx`. / EN: test of artifact perk text rendering: optional `urlElement` param (official Bungie element icon), previous behaviour when absent, `[icone arc]` token = weapon not element, Prismatic keeps its drawing without official icon, ARTEFACTS data consistency.
import { renderToStaticMarkup } from "react-dom/server";
import { rendreTextePerk } from "../../src/components/RenduTextePerk";
import { ARTEFACTS } from "../../src/data/artefacts";
import type { DamageElement } from "../../src/types/build";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(detail).slice(0, 600)); };

const url = (e: DamageElement) => (e === "solaire" ? "https://www.bungie.net/test/solaire.png" : undefined);

// 1. avec urlElement : l'icône officielle de l'élément apparaît dans le HTML
const avecUrl = renderToStaticMarkup(<>{rendreTextePerk('avec un [icone fusil de précision][icone solaire] "fusil de précision solaire"', url)}</>);
ok("avec urlElement : le HTML contient src=\"https://www.bungie.net/test/solaire.png\"", avecUrl.includes('src="https://www.bungie.net/test/solaire.png"'), avecUrl.slice(0, 400));

// 2. sans urlElement : comportement d'avant (aucune URL externe)
const sansUrl = renderToStaticMarkup(<>{rendreTextePerk('avec un [icone fusil de précision][icone solaire] "fusil de précision solaire"')}</>);
ok("sans urlElement : le HTML ne contient pas bungie.net/test (comportement d'avant)", !sansUrl.includes("bungie.net/test"), sansUrl.slice(0, 400));

// 3. `[icone arc]` désigne l'arme, pas l'élément : urlElement n'est jamais appelé
let appelee = false;
const urlEspion = (e: DamageElement) => { appelee = true; return url(e); };
renderToStaticMarkup(<>{rendreTextePerk('des [icone arc] "arcs"', urlEspion)}</>);
ok("[icone arc] : urlElement jamais appelé (le jeton tombe sur la table des ARMES)", !appelee);

// 4. Prismatique sans icône officielle (url rend undefined) : rendu sans erreur, dessin conservé
const prisma = renderToStaticMarkup(<>{rendreTextePerk('[icone prismatique] "prismatique"', url)}</>);
ok("[icone prismatique] : rendu sans erreur quand urlElement rend undefined (dessin conservé)", prisma.includes("prismatique") && prisma.includes("<svg"), prisma.slice(0, 300));

// 5. données : toute description contenant [icone fusil automatique] contient aussi le nom entre guillemets
const manquants: string[] = [];
for (const a of ARTEFACTS) {
  for (const tier of [1, 2, 3] as const) {
    for (const p of a.perksParTier[tier]) {
      if (p.description.includes("[icone fusil automatique]") && !p.description.includes('[icone fusil automatique] "fusil automatique"')) {
        manquants.push(`${a.nom} / ${p.nom}`);
      }
    }
  }
}
ok("ARTEFACTS : chaque [icone fusil automatique] est suivi de \"fusil automatique\" entre guillemets", manquants.length === 0, manquants.join(" | "));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
