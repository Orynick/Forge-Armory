// FR : ⚠️ AJOUT (chantier draft-tutoriel-accueil) - TUTORIEL D'ACCUEIL affiché au
// premier lancement de l'appli. La marque « vu » est mémorisée dans le
// navigateur (localStorage, préfixe historique `d2ba.`), même technique que le
// mode diagnostic (lib/modeDiagnostic.ts). Tant que la marque est absente, le
// tutoriel se réaffiche à chaque lancement ; le bouton « Passer » et la touche
// Échap la posent aussi. Jamais d'erreur si le stockage est indisponible.
// EN: onboarding tutorial shown on FIRST launch; the "seen" flag is remembered
// in the browser (localStorage, historical `d2ba.` prefix), same technique as
// the diagnostic mode. Never throws if storage is unavailable.

export const CLE_TUTORIEL_ACCUEIL = "d2ba.tutorielAccueil.vu";

/** FR : le tutoriel d'accueil a-t-il déjà été vu (ou passé) ? / EN: has the onboarding tutorial already been seen (or skipped)? */
export function tutorielAccueilVu(): boolean {
  try {
    return window.localStorage.getItem(CLE_TUTORIEL_ACCUEIL) === "1";
  } catch {
    return false;
  }
}

/** FR : pose la marque « vu » (tutoriel terminé ou passé). Sans effet si le stockage est indisponible. / EN: set the "seen" flag (tutorial finished or skipped). */
export function marquerTutorielAccueilVu(): void {
  try {
    window.localStorage.setItem(CLE_TUTORIEL_ACCUEIL, "1");
  } catch {
    /* stockage indisponible : le tutoriel réapparaîtra au prochain lancement */
  }
}
