// FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - DÉCISION DE DÉMARRAGE du Manifest (demande de l'utilisateur, 13/10/2026 : « si le Manifest est périmé, et uniquement dans ce cas, téléchargement du nouveau »). Fonctions SANS interface, pour être testées à fond ; `RechercheManifest` n'y branche que ses états.
// FR : RÈGLES de DÉMARRAGE (état fourni par `etatCachesManifests`) :
//   - le français est la langue OBLIGATOIRE de l'appli : sans cache français, rien n'est jamais lancé seul (premier téléchargement = un clic) ;
//   - sur PC COMME sur téléphone, seul le français est chargé au démarrage : à jour depuis le cache, périmé retéléchargé automatiquement ;
//   - l'anglais n'est NI ouvert NI retéléchargé au démarrage ; sur PC, il sera préparé à la première recherche s'il est en cache ;
//   - une langue absente n'est JAMAIS téléchargée seule ; état inconnu (hors ligne, Bungie indisponible) : rien, le bouton manuel reste affiché.
// EN: Startup rules: French is mandatory; on PC AND phone only French loads at startup (current from cache, outdated re-downloaded); English is neither opened nor refreshed until on-demand search; absent languages and unknown states never download silently.
// FR : ⚠️ CORRIGÉ (21/12/2026, BUG-blocage-chargement) - le PC suit désormais la règle « français seul » déjà utilisée sur téléphone : l'anglais est préparé à la demande, plus au démarrage. Le paramètre `telephone` est conservé pour la compatibilité des appelants. / EN: ⚠️ FIXED (2026-12-21, BUG-blocage-chargement) - PC now follows the phone's French-only startup rule; English is prepared on demand. The `telephone` parameter remains for caller compatibility.

import { messageDeCode } from "../codesDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7) : bandeau de mise à jour en FA-MAN-05. / EN: update banner as FA-MAN-05.

export type LangueManifest = "fr" | "en";
export type EtatCaches = Partial<Record<LangueManifest, "a-jour" | "perime" | "absent">>;
export type Decision = { action: "rien" } | { action: "charger"; langues: LangueManifest[]; raison: "a-jour" | "perime" };

export function decider(etat: EtatCaches | null | undefined, _telephone = false): Decision {
  if (!etat) return { action: "rien" };
  if (!etat.fr || etat.fr === "absent") return { action: "rien" };
  if (etat.fr === "perime") return { action: "charger", langues: ["fr"], raison: "perime" };
  if (etat.fr === "a-jour") return { action: "charger", langues: ["fr"], raison: "a-jour" };
  return { action: "rien" };
}

export interface DependancesDemarrage {
  lireEtat: () => Promise<EtatCaches | null>;
  /** FR : charge ces langues ; renvoie vrai si tout s'est bien passé (les erreurs sont déjà affichées par l'appelant). / EN: loads these languages; true on success. */
  charger: (langues: LangueManifest[]) => Promise<boolean>;
  /** FR : message affiché à l'utilisateur ; `null` l'efface. / EN: message shown to the user; null clears it. */
  annoncer: (message: string | null) => void;
}

export async function demarrerManifests(dep: DependancesDemarrage, telephone = false): Promise<Decision & { reussi?: boolean }> {
  const decision = decider(await dep.lireEtat(), telephone);
  if (decision.action === "rien") return decision;
  if (decision.raison === "a-jour") {
    dep.annoncer(null);
    return { ...decision, reussi: await dep.charger(decision.langues) };
  }
  const noms = decision.langues.map((l) => (l === "fr" ? "français" : "anglais")).join(" et ");
  // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7 + demande d'Ory) : le bandeau « mise à jour automatique en cours » devient FA-MAN-05 (message exact du catalogue) — plus aucun mot « Manifest » visible par l'utilisateur dans ce bandeau. / EN: the "automatic update in progress" banner becomes FA-MAN-05 (exact catalogue message) — no "Manifest" word visible to the user in this banner.
  dep.annoncer(`${messageDeCode("FA-MAN-05")} (${noms}, environ 100 Mo par langue)`);
  const reussi = await dep.charger(decision.langues);
  dep.annoncer(
    reussi
      ? "✅ Données du jeu mises à jour automatiquement (nouvelle version publiée par Bungie)."
      : "⚠️ La mise à jour automatique des données du jeu a échoué : le bouton « Charger les données du jeu » permet de réessayer."
  );
  return { ...decision, reussi };
}
