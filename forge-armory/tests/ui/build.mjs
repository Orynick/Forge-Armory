// FR : ⚠️ AJOUT (12/10/2026, v0.4.0) - construit les petites pages de test d'interface (esbuild) à partir des VRAIS composants et de la VRAIE feuille de style. Usage, depuis la racine du projet :
//   node tests/ui/build.mjs <nom-de-l'entrée>      (ex. : selecteur ; lit tests/ui/entree-<nom>.tsx, écrit tests/ui/_sortie/<nom>.html + .js)
// esbuild et react sont cherchés dans node_modules du projet (après `npm install`), sinon dans les modules globaux de l'environnement de travail.
// EN: ⚠️ ADDED - builds the small UI test pages from the REAL components and stylesheet.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const racine = process.cwd();
const GLOBAUX = ["/home/claude/.npm-global/lib/node_modules/tsx/node_modules", "/home/claude/.npm-global/lib/node_modules"];
function trouver(nom) {
  for (const base of [racine, ...GLOBAUX]) { try { return require(require.resolve(nom, { paths: [base] })); } catch { /* suivant */ } }
  throw new Error(`module introuvable : ${nom}`);
}
const esbuild = trouver("esbuild");
const nom = process.argv[2];
// FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - `node tests/ui/build.mjs <nom> dev` construit la même page en MODE DÉVELOPPEMENT (`import.meta.env.DEV` vrai : boutons réservés au développement visibles), sous le nom `<nom>-dev`. EN: optional dev-mode build.
const modeDev = process.argv[3] === "dev";
const nomSortie = modeDev ? `${nom}-dev` : nom;
const versionApp = JSON.parse(fs.readFileSync(path.join(racine, "package.json"), "utf8")).version ?? "0.0.0";
const versionCourteApp = versionApp.split("-")[0];
if (!nom) throw new Error("préciser l'entrée : node tests/ui/build.mjs <nom>");
const sortie = path.join(racine, "tests/ui/_sortie"); fs.mkdirSync(sortie, { recursive: true });
const nodePaths = [path.join(racine, "node_modules"), ...GLOBAUX.filter((p) => !p.includes("tsx"))];
// FR : ⚠️ AJOUT (12/10/2026) - (1) modules FACTICES pour ce que les pages de test n'utilisent jamais (sql.js, fflate, idb) ; (2) FAUX inventaire à la place du module qui interroge Bungie (`tests/ui/faux/inventaire.ts`). EN: stub modules and a fake inventory for UI test pages.
const fauxInventaire = path.join(racine, "tests/ui/faux/inventaire.ts");
const substitutions = { name: "substitutions-de-test", setup(b) {
  b.onResolve({ filter: /^(sql\.js(\/.*)?|fflate|idb)$/ }, (a) => ({ path: a.path, namespace: "factice" }));
  b.onLoad({ filter: /.*/, namespace: "factice" }, () => ({ loader: "js", contents: "const indisponible = () => { throw new Error('module indisponible dans les tests'); }; export default indisponible; export const unzipSync = indisponible, openDB = indisponible;" }));
  b.onResolve({ filter: /(^|\/)bungie\/inventaire$/ }, (a) => {   // ⚠️ CHANGÉ (27/12/2026, C2-6c1) : le filtre était `/lib\/bungie\/inventaire$/` ; les hooks de `src/lib/forge/` importent `../bungie/inventaire` (sans `lib/`) et doivent eux aussi recevoir le faux inventaire. SAUF `inventairePartage.tsx` (import `./bungie/inventaire`) : le VRAI fournisseur partagé garde le VRAI module, comme avant (son compteur de lectures `__lecturesInventaire` passe par le faux fetch). / EN: ⚠️ CHANGED - widened so the hooks get the fake too, EXCEPT the shared provider, which keeps the real module (its read counter goes through the fake fetch).
    if (a.importer.endsWith(path.join("lib", "inventairePartage.tsx"))) return undefined;
    return { path: fauxInventaire };
  });
  // FR : ⚠️ AJOUT (12/12/2026, rapatriement #57) - import `?raw` (CHANGELOG.md embarqué par FenetreChangelog) : servi comme texte. / EN: `?raw` imports served as text.
  b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: path.resolve(a.resolveDir, a.path.slice(0, -4)), namespace: "raw" }));
  b.onLoad({ filter: /.*/, namespace: "raw" }, (a) => ({ loader: "text", contents: fs.readFileSync(a.path, "utf8") }));
  // FR : ⚠️ AJOUT (12/10/2026, v0.4.2) - faux module d'authentification (jeton fixe, session expirée simulable) : remplace `lib/bungie/oauth`, quel que soit le chemin relatif par lequel il est importé. EN: fake auth module.
  b.onResolve({ filter: /(^|\/)oauth$/ }, (a) => (path.resolve(a.resolveDir, a.path).endsWith(path.join("lib", "bungie", "oauth")) ? { path: path.join(racine, "tests/ui/faux/oauth.ts") } : undefined));
  // FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - doubles de `download`, `search` et `perkSource` (réseau, disque, indexation) : ils RÉUTILISENT le vrai module et ne changent que ces points, et seulement si la page définit un scénario `window.__manifest`. Le double importe le vrai module par son chemin complet (avec `.ts`) : pas de boucle. EN: test doubles that re-export the real modules.
  // FR : ⚠️ AJOUT (27/12/2026, C2-6c2, correction de relecture PR #156) : doubles de `catalogueArmes` et `catalogueArmures` (retard de la construction du catalogue, `catalogueLent`). / EN: catalog modules doubles (delayed catalog build).
  const doubles = [["manifest/download", "tests/ui/faux/download.ts"], ["manifest/search", "tests/ui/faux/search.ts"], ["manifest/perkSource", "tests/ui/faux/perkSource.ts"], ["manifest/catalogueArmes", "tests/ui/faux/catalogueArmes.ts"], ["manifest/catalogueArmures", "tests/ui/faux/catalogueArmures.ts"]];
  b.onResolve({ filter: /(^|\/)(download|search|perkSource|catalogueArmes|catalogueArmures)$/ }, (a) => {
    if (a.importer.includes(`${path.sep}faux${path.sep}`)) return undefined;
    const cible = path.resolve(a.resolveDir, a.path);
    const trouve = doubles.find(([fin]) => cible.endsWith(path.join("lib", ...fin.split("/"))));
    return trouve ? { path: path.join(racine, trouve[1]) } : undefined;
  });
} };
await esbuild.build({
  plugins: [substitutions],
  entryPoints: [path.join(racine, `tests/ui/entree-${nom}.tsx`)], bundle: true, format: "iife", outfile: path.join(sortie, `${nomSortie}.js`), jsx: "automatic", nodePaths, logLevel: "error",
  // FR : ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A12) - `__VERSION_APP__` ajouté : les pages qui montent `DashboardPage` (ex. entree-parcours) l'utilisent (pied de page Crédits) ; sans define, le bundle plante au rendu. / EN: `__VERSION_APP__` added: pages mounting `DashboardPage` use it (Credits footer).
  // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B4.4) : VITE_LIEN_TELECHARGEMENT_PC ajouté à l'env de test (lien https factice) — permet de tester le rappel « Télécharger l'application » quand la page pose __WEB__=true. / EN: fake https download link in the test env.
  define: { "import.meta.env": JSON.stringify({ BASE_URL: `file://${racine}/public/`, DEV: modeDev, MODE: "test", VITE_LIEN_TELECHARGEMENT_PC: "https://exemple.org/forge-armory-setup.exe" }), "__VERSION_APP__": JSON.stringify(versionApp) },
  loader: { ".svg": "dataurl" },
});
const css = fs.readFileSync(path.join(racine, "src/index.css"), "utf-8");
// FR : ⚠️ CHANGÉ (15/12/2026, lot B, B4.4) : si la page d'entrée importe charte.css (ex. barre-pret), la feuille de la charte est AUSSI embarquée dans le HTML (les composants B0 en ont besoin pour le vrai rendu). / EN: if the entry imports charte.css, the charter stylesheet is also inlined.
const entreeSrc = fs.readFileSync(path.join(racine, `tests/ui/entree-${nom}.tsx`), "utf-8");
const charte = entreeSrc.includes("charte.css") ? `<style>${fs.readFileSync(path.join(racine, "src/styles/charte.css"), "utf-8")}</style>` : "";
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-4) - neutralise la présentation dans toutes les séries existantes, sauf si l'URL contient `presentation=` (risque n° 1 du §9).
// EN: CHANGED - neutralizes the presentation in every existing UI series unless the URL contains `presentation=` (§9 risk #1).
const etatNeutralise = JSON.stringify({ nePlusAfficher: true, versionVue: versionCourteApp });
const scriptNeutralisation = `<script>try{if(!location.href.includes("presentation=")){localStorage.setItem("forge-armory.presentation.v1",${JSON.stringify(etatNeutralise)})}}catch{}</script>`;
fs.writeFileSync(path.join(sortie, `${nomSortie}.html`), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${scriptNeutralisation}<style>${css}</style>${charte}</head><body><div id="racine"></div><script src="${nomSortie}.js"></script></body></html>`);
console.log(`construit : tests/ui/_sortie/${nomSortie}.html`);
