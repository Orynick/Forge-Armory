// FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - DÉCISION DE DÉMARRAGE du Manifest (demande de l'utilisateur, 13/10/2026 : « si le Manifest est périmé, et uniquement dans ce cas, téléchargement du nouveau »). Fonctions SANS interface, pour être testées à fond ; `RechercheManifest` n'y branche que ses états.
// FR : RÈGLES de DÉMARRAGE (état fourni par `etatCachesManifests`) :
//   - le français est la langue OBLIGATOIRE de l'appli : sans cache français, rien n'est jamais lancé seul (premier téléchargement = un clic) ;
//   - sur PC, FR et EN en cache sont chargés ensemble ; une langue périmée est retéléchargée, sans jamais ajouter une langue absente ;
//   - clarification d'Ory du 22/12/2026 : FR à jour + EN absent → FR depuis le cache, puis EN téléchargé automatiquement ; raison interne `absent`, sans annonce de mise à jour ;
//   - FR périmé + EN absent reste FR seul ; sur téléphone, seul le français est chargé et l'anglais est ignoré ;
//   - état inconnu (hors ligne, Bungie indisponible) : rien, le bouton manuel reste affiché.
// EN: Startup rules: French is mandatory; on PC cached FR+EN load together and outdated languages refresh; Ory clarification (2026-12-22) loads cached FR then downloads EN automatically when FR is current and EN is absent, without an update announcement; FR outdated + EN absent remains FR only; phones load French only; unknown state does nothing.
// FR : ⚠️ CHANGÉ (22/12/2026, lot C1, C1-7, BUG-blocage-chargement) - applique la clarification Ory : FR à jour + EN absent charge FR depuis le cache puis EN, sans annonce. / EN: ⚠️ CHANGED - applies Ory's clarification: current FR + absent EN loads cached FR then EN, silently.

import { messageDeCode } from "../codesDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7) : bandeau de mise à jour en FA-MAN-05. / EN: update banner as FA-MAN-05.

export type LangueManifest = "fr" | "en";
export type EtatCaches = Partial<Record<LangueManifest, "a-jour" | "perime" | "absent">>;
export type Decision = { action: "rien" } | { action: "charger"; langues: LangueManifest[]; raison: "a-jour" | "perime" | "absent" };

const LANGUES: LangueManifest[] = ["fr", "en"];

export function decider(etat: EtatCaches | null | undefined, telephone = false): Decision {
  if (!etat) return { action: "rien" };
  if (!etat.fr || etat.fr === "absent") return { action: "rien" };
  // FR : ⚠️ TÉLÉPHONE (spec mobile-phase-0 §2.4) : seul le FRANÇAIS compte ; l'anglais est ignoré, jamais téléchargé ni chargé. / EN: phone: only French matters; English is ignored and never downloaded or loaded.
  if (telephone) {
    if (etat.fr === "perime") return { action: "charger", langues: ["fr"], raison: "perime" };
    if (etat.fr === "a-jour") return { action: "charger", langues: ["fr"], raison: "a-jour" };
    return { action: "rien" };
  }
  // FR : ⚠️ CHANGÉ (22/12/2026, lot C1, C1-7, clarification Ory) - FR à jour + EN absent : FR depuis le cache, puis EN téléchargé automatiquement ; `absent` distingue ce chargement initial d'une mise à jour. / EN: ⚠️ CHANGED - Ory clarification: current FR + absent EN loads cached FR, then downloads EN automatically; `absent` distinguishes this initial load from an update.
  if (etat.fr === "a-jour" && etat.en === "absent") return { action: "charger", langues: ["fr", "en"], raison: "absent" };
  const presentes = LANGUES.filter((l) => etat[l] && etat[l] !== "absent");
  if (presentes.some((l) => etat[l] === "perime")) return { action: "charger", langues: presentes, raison: "perime" };
  if (etat.fr === "a-jour" && etat.en === "a-jour") return { action: "charger", langues: ["fr", "en"], raison: "a-jour" };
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
  // FR : ⚠️ CHANGÉ (22/12/2026, lot C1, C1-7) - `absent` (clarification Ory) est un chargement initial silencieux, pas une mise à jour : aucun bandeau FA-MAN-05 ni message de réussite/échec de mise à jour. / EN: ⚠️ CHANGED - `absent` (Ory clarification) is a silent initial load, not an update: no FA-MAN-05 banner or update success/failure message.
  if (decision.raison === "a-jour" || decision.raison === "absent") {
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
