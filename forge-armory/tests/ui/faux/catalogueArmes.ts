// FR : ⚠️ AJOUT (27/12/2026, C2-6c2, correction de relecture PR #156) - DOUBLE de `lib/manifest/catalogueArmes` pour les pages de test : ré-exporte le VRAI module tel quel et ne retarde QUE `construireCatalogueArmes` quand le scénario `window.__manifest` pose `catalogueLent` (ms) — simule la construction du catalogue sur un vrai Manifest (plusieurs secondes). / EN: test double of the weapons catalog module: the real module is re-exported as-is; only the catalog build is delayed when the scenario sets `catalogueLent`.
import * as reel from "../../../src/lib/manifest/catalogueArmes.ts";
export * from "../../../src/lib/manifest/catalogueArmes.ts";

interface Scenario { catalogueLent?: number }
const scenario = () => (window as unknown as { __manifest?: Scenario }).__manifest;

export const construireCatalogueArmes: typeof reel.construireCatalogueArmes = (db, options) => {
  const s = scenario();
  if (!s?.catalogueLent) return reel.construireCatalogueArmes(db, options);
  return new Promise((resolve, reject) => {
    setTimeout(() => { void reel.construireCatalogueArmes(db, options).then(resolve, reject); }, s.catalogueLent);
  });
};
