// FR : ⚠️ AJOUT (27/12/2026, C2-6c2, correction de relecture PR #156) - DOUBLE de `lib/manifest/catalogueArmures` pour les pages de test : ré-exporte le VRAI module tel quel et ne retarde QUE `construireCatalogueArmures` quand le scénario `window.__manifest` pose `catalogueLent` (ms). / EN: test double of the armor catalog module: the real module is re-exported as-is; only the catalog build is delayed when the scenario sets `catalogueLent`.
import * as reel from "../../../src/lib/manifest/catalogueArmures.ts";
export * from "../../../src/lib/manifest/catalogueArmures.ts";

interface Scenario { catalogueLent?: number }
const scenario = () => (window as unknown as { __manifest?: Scenario }).__manifest;

export const construireCatalogueArmures: typeof reel.construireCatalogueArmures = (db, options) => {
  const s = scenario();
  if (!s?.catalogueLent) return reel.construireCatalogueArmures(db, options);
  return new Promise((resolve, reject) => {
    setTimeout(() => { void reel.construireCatalogueArmures(db, options).then(resolve, reject); }, s.catalogueLent);
  });
};
