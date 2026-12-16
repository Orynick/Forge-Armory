// FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B9.5) - page d'entrée du test d'interface `repli`
// (pas de défilement horizontal) : l'appli complète (DashboardPage dans MemoryRouter, comme
// entree-panneau-resultat) avec les faux modules Bungie et un faux Manifest. `?vue=forge|loadouts`
// choisit l'adresse de départ (analyseur par défaut). Le brouillon B6 est semé avec une arme 5010 et
// un casque 5301 (build « complet » enough pour le panneau Résultat) sauf `?vide=1`.
//   `window.__pret` : prêt quand la page est montée ;
//   `window.__deborde()` : élément le plus large que la fenêtre + scrollWidth (sonde de mesure).
// EN: entry page of the `repli` UI test (no horizontal scroll): the full app (DashboardPage in a
// MemoryRouter) with fake Bungie modules and a fake Manifest. `?vue=forge|loadouts` picks the start
// path. The B6 draft is seeded with weapon 5010 + helmet 5301 unless `?vide=1`.
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../src/styles/charte.css";   // ⚠️ AJOUT (16/12/2026, lot B, B9.5) : la page charge la charte (build.mjs l'embarque alors dans le HTML). / EN: the page loads the charter (inlined by build.mjs).
import DashboardPage from "../../src/pages/DashboardPage";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { installerFauxBungie } from "./faux/bungie";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers, ajouterArmureForge } from "../logique/fixtures/fauxManifest";
import { demoBuild } from "../../src/data/demoBuild";
import { CLE_BROUILLON_MON_BUILD } from "../../src/lib/brouillonMonBuild";

const w = window as unknown as { __pret: boolean; __manifest?: unknown; __deborde?: () => unknown };
const params = new URLSearchParams(location.search);
installerFauxBungie();

const defs = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defs);
ajouterArmureForge(defs);
const { db } = creerFausseDb(defs);
w.__manifest = { etat: { fr: "a-jour", en: "a-jour" }, appels: [], simulations: [], db };

if (!params.has("vide")) {
  const b = structuredClone(demoBuild);
  b.subclass = { ...b.subclass, element: "solaire" };
  b.armes[0] = {
    ...b.armes[0], itemHash: 5010, itemInstanceId: "w1", slot: "energie",
    perkHashes: [6901, 6912, 6921, 6931],
    perksParColonne: [{ socketIndex: 1, hash: 6901 }, { socketIndex: 2, hash: 6912 }, { socketIndex: 3, hash: 6921 }, { socketIndex: 4, hash: 6931 }],
  };
  b.armure[0] = {
    ...b.armure[0], itemHash: 5301, itemInstanceId: "a1", slot: "casque",
    stats: { sante: 20, melee: 10, grenade: 15, super: 8, classe: 12, arme: 25 },
    energie: { capacite: 5, utilisee: 3 },
    perkHashes: [7401, 7402, 7411, 7421, 7431],
    perksParColonne: [{ socketIndex: 0, hash: 7401 }, { socketIndex: 1, hash: 7402 }, { socketIndex: 2, hash: 7411 }, { socketIndex: 3, hash: 7421 }, { socketIndex: 4, hash: 7431 }],
  } as never;
  localStorage.setItem(CLE_BROUILLON_MON_BUILD, JSON.stringify(b));
}

// FR : sonde de mesure : élément le plus large que la fenêtre (et sa largeur), + scrollWidth. / EN: measuring probe: widest element vs the window (+ scrollWidth).
w.__deborde = () => {
  let max = 0, el: Element | null = null;
  document.querySelectorAll("body *").forEach((e) => {
    const r = e.getBoundingClientRect();
    if (r.width > max && r.width > window.innerWidth) { max = r.width; el = e; }
  });
  return {
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    plusLarge: el ? { balise: el.tagName, classe: String(el.getAttribute("class")).slice(0, 80), data: Object.fromEntries([...el.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value])), largeur: Math.round(max) } : null,
  };
};

const vueInitiale = params.get("vue") === "forge" ? "/forge" : params.get("vue") === "loadouts" ? "/load-outs" : "/";

createRoot(document.getElementById("racine")!).render(
  <MemoryRouter initialEntries={[vueInitiale]}>
    <ConfirmationProvider>
      <BlocsRepliablesProvider>
        <div className="app-shell">   {/* ⚠️ AJOUT (16/12/2026, lot B, B9.5) : comme App.tsx — les règles B9 sont scopées à .app-shell. / EN: like App.tsx — B9 rules are scoped to .app-shell. */}
          <DashboardPage />
        </div>
      </BlocsRepliablesProvider>
    </ConfirmationProvider>
  </MemoryRouter>
);
w.__pret = true;
