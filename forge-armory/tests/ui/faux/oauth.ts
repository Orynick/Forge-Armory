// FR : ⚠️ AJOUT (12/10/2026, v0.4.2) - FAUX module d'authentification pour les tests d'interface : un jeton fixe, sans réseau ; `window.__bungie.sessionExpiree = true` simule une session expirée. EN: ⚠️ ADDED - fake auth module for UI tests.
export const EVENEMENT_SESSION_EXPIREE = "forge:session-expiree";
export function signalerSessionExpiree(): void { window.dispatchEvent(new Event(EVENEMENT_SESSION_EXPIREE)); }
export class SessionExpiree extends Error {
  constructor() { super("Votre session Bungie a expiré. Reconnectez-vous pour continuer."); this.name = "SessionExpiree"; }
}
export async function obtenirAccessTokenValide(): Promise<string> {
  if ((window as unknown as { __bungie?: { sessionExpiree?: boolean } }).__bungie?.sessionExpiree) throw new SessionExpiree();
  return "jeton-de-test";
}
// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A0bis) - `lireTokens` manquait : importé par `src/lib/proprietaire.ts` (et `dim/apiKey.ts`), le build des pages de test échouait. Jeton fixe de test, null si session expirée simulée. EN: lireTokens was missing (imported by src/lib/proprietaire.ts); fixed test token.
export interface TokenSet {
  access_token: string;
  refresh_token?: string;
  expires_at: number;
  membership_id: string;
}
export function lireTokens(): TokenSet | null {
  const b = (window as unknown as { __bungie?: { sessionExpiree?: boolean; deconnecte?: boolean } }).__bungie;
  if (b?.sessionExpiree || b?.deconnecte) return null;
  return { access_token: "jeton-de-test", expires_at: Date.now() + 3600e3, membership_id: "4611686918400000000" };
}
// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A0bis) - `estBureau` manquait aussi (importé par RappelAppliPC) : false dans un navigateur de test (site web). EN: estBureau was missing too; false in a test browser (website).
export function estBureau(): boolean { return false; }

// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - exports manquants pour monter `DashboardPage` en entier dans les pages de test : la redirection OAuth est journalisée (jamais de navigation), `deconnecter` pose un drapeau lu par `lireTokens`/`etatSession`, `expirerSessionPourTest` simule l'expiration. EN: missing exports so test pages can mount the full DashboardPage.
export function redirigerVersAutorisation(): void {
  (window as unknown as { __redirigeOAuth?: number }).__redirigeOAuth = ((window as unknown as { __redirigeOAuth?: number }).__redirigeOAuth ?? 0) + 1;
}
export function deconnecter(): void {
  (window as unknown as { __bungie?: { sessionExpiree?: boolean; deconnecte?: boolean } }).__bungie && ((window as unknown as { __bungie: { deconnecte: boolean } }).__bungie.deconnecte = true);
}
export function etatSession(): "absente" | "valide" | "expiree" {
  const b = (window as unknown as { __bungie?: { sessionExpiree?: boolean; deconnecte?: boolean } }).__bungie;
  if (b?.sessionExpiree) return "expiree";
  if (b?.deconnecte) return "absente";
  return lireTokens() ? "valide" : "absente";
}
export function expirerSessionPourTest(): boolean {
  const b = (window as unknown as { __bungie?: { sessionExpiree?: boolean } }).__bungie;
  if (!b || !lireTokens()) return false;
  b.sessionExpiree = true;
  return true;
}
export async function connecterViaBureau(): Promise<void> { /* rien en test navigateur */ }
// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B6.3) - exports manquants pour monter `AuthCallbackPage` dans une page de test (entrée `adresses`) : échange toujours réussi, état toujours valide. / EN: missing exports to mount `AuthCallbackPage` in a test page (entry `adresses`): exchange always succeeds, state always valid.
export function validerEtatOAuth(_state: string | null): boolean { return true; }
export async function echangerCodeContreTokens(_code: string): Promise<void> { /* jeton fixe déjà en place via lireTokens */ }
