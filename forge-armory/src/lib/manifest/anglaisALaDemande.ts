import type { Database } from "sql.js";
import type { EtatCacheManifest, ResultatManifest } from "./download";

// FR : ⚠️ CORRIGÉ (21/12/2026, BUG-blocage-chargement) - préparation de l'anglais À LA DEMANDE, sans interface et réutilisable par l'explorateur C2. Une fabrique par session mémorise la promesse de succès ; deux appels rapprochés la partagent ; absent, état inconnu ou échec la libèrent pour permettre une nouvelle tentative. / EN: ⚠️ FIXED (2026-12-21, BUG-blocage-chargement) - on-demand English preparation, UI-free and reusable by the C2 explorer. One factory per session memorizes the success promise; concurrent calls share it; absent, unknown or failed preparation releases it for a retry.

export interface OptionsPreparationAnglais {
  /** FR : vrai pour le bouton manuel, qui télécharge FR+EN même si EN est absent. / EN: true for the manual button, which downloads FR+EN even when EN is absent. */
  forcer?: boolean;
  signal?: AbortSignal;
  onProgress?: (etape: string) => void;
}

export interface DependancesAnglaisALaDemande {
  telephone: boolean;
  /** FR : état EN seul ; `null`/`undefined` = inconnu, traité comme absent sans téléchargement et avec nouvel essai possible. / EN: EN-only state; null/undefined means unknown, treated as absent without download and with retry allowed. */
  lireEtat: () => Promise<EtatCacheManifest | null | undefined>;
  /** FR : équivalent d'`assurerManifestAJour` : retélécharge si périmé puis ouvre la base. / EN: equivalent of `assurerManifestAJour`: refreshes an outdated cache then opens the DB. */
  assurerAJour: (options: OptionsPreparationAnglais) => Promise<ResultatManifest>;
  /** FR : indexe la base ouverte ; l'appelant y enregistre notamment « indexation (EN) ». / EN: indexes the open DB; the caller records « indexation (EN) » there. */
  indexer: (resultat: ResultatManifest, options: OptionsPreparationAnglais) => Promise<void>;
}

export type PreparationAnglaisALaDemande = (options?: OptionsPreparationAnglais) => Promise<Database | null>;

export function creerPreparationAnglaisALaDemande(dependances: DependancesAnglaisALaDemande): PreparationAnglaisALaDemande {
  let promesse: Promise<Database | null> | null = null;
  return (options = {}) => {
    if (dependances.telephone) return Promise.resolve(null);
    if (promesse) return promesse;
    const courante = (async () => {
      const etat = await dependances.lireEtat();
      options.signal?.throwIfAborted();
      if (!options.forcer && etat !== "a-jour" && etat !== "perime") return null;
      const resultat = await dependances.assurerAJour(options);
      options.signal?.throwIfAborted();
      await dependances.indexer(resultat, options);
      options.signal?.throwIfAborted();
      return resultat.db;
    })();
    promesse = courante;
    void courante.then(
      (resultat) => { if (resultat === null && promesse === courante) promesse = null; },
      () => { if (promesse === courante) promesse = null; }
    );
    return courante;
  };
}
