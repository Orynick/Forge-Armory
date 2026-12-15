// FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - DOUBLE de `lib/manifest/download` pour les pages de test : réutilise le VRAI module (tout est ré-exporté tel quel) et ne remplace QUE ce qui touche au réseau et au disque (état des caches, téléchargement d'une langue, simulation), et SEULEMENT quand la page a défini un scénario `window.__manifest` ; sinon il délègue au vrai code.
// Scénario : { etat (état des caches renvoyé), delaiEtat, delai (durée du « téléchargement »), echec, cachePresent, appels (langues demandées, journal), simulations }. EN: ⚠️ ADDED - test double of the download module: re-exports the real one, overrides only network/disk parts when a scenario is defined.
import * as reel from "../../../src/lib/manifest/download.ts";
export * from "../../../src/lib/manifest/download.ts";

interface Scenario { etat: unknown; delaiEtat?: number; delai?: number; echec?: boolean; cachePresent?: string[]; appels: string[]; simulations: string[][] }
const scenario = () => (window as unknown as { __manifest?: Scenario }).__manifest;
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const etatCachesManifests: typeof reel.etatCachesManifests = async (...a) => {
  const s = scenario(); if (!s) return reel.etatCachesManifests(...a);
  await attendre(s.delaiEtat ?? 250); return s.etat as never;
};
export const assurerManifestAJour: typeof reel.assurerManifestAJour = async (onProgress, langue = "fr", signal) => {
  const s = scenario(); if (!s) return reel.assurerManifestAJour(onProgress, langue, signal);
  s.appels.push(langue);
  // ⚠️ CHANGÉ (15/12/2026, lot B, B2.2) : mêmes textes en français simple que le vrai module. / EN: same plain French steps as the real module.
  onProgress?.(`Téléchargement des données du jeu (${langue === "fr" ? "français" : "anglais"})…`);
  await attendre(s.delai ?? 300);
  // ⚠️ CHANGÉ (15/12/2026, lot B, B2.2) : même message d'erreur que le vrai module. / EN: same error message as the real module.
  if (s.echec) throw new Error("Le téléchargement des données du jeu a échoué (503).");
  return { db: ((s as unknown as { db?: unknown }).db ?? { faux: langue }) as never, version: "V-test" };   // ⚠️ CHANGÉ (12/12/2026, lot A, A12) : le scénario peut fournir un vrai faux db
};
export const simulerManifestPerime: typeof reel.simulerManifestPerime = async (...a) => {
  const s = scenario(); if (!s) return reel.simulerManifestPerime(...a);
  const marquees = s.cachePresent ?? ["fr"]; s.simulations.push(marquees); return marquees;
};
