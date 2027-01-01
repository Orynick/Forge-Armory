/** FR : bit « objectif non complété » de DestinyRecordState. ⚠️ CHANGÉ (23/10/2026, TODO n°23) : EXPORTÉ pour être réutilisé par la page Accomplissements (même logique d'état, records de sceaux). / EN: DestinyRecordState's "objective not completed" bit. CHANGED - EXPORTED for reuse by the Accomplishments page (same state logic, seal records). */
export const BIT_OBJECTIF_NON_COMPLETE = 4;

// FR : ⚠️ AJOUT (24/08/2026) - récupération DÉDIÉE des triomphes.
//
// Choix délibéré d'un appel séparé plutôt que d'élargir celui de
// l'inventaire : le composant 900 (Records) renvoie TOUS les triomphes du
// compte (des milliers), alors que l'inventaire est déjà un appel lourd,
// rechargé à chaque changement d'équipement. Les mélanger ralentirait
// chaque rafraîchissement d'inventaire pour une donnée qui, elle, ne change
// qu'après avoir terminé un donjon.
//
// EN: ⚠️ ADDED - DEDICATED triumph fetch. Deliberately a separate call
// rather than widening the inventory one: component 900 returns ALL of the
// account's triumphs (thousands), while the inventory call is already heavy
// and refreshed on every gear change. Merging them would slow every
// inventory refresh for data that only changes after completing a dungeon.
import { BUNGIE_API_ROOT, bungieConfig } from "./config";
import { DestinyMembership } from "./api";
import { obtenirAccessTokenValide } from "./oauth";

export async function recupererProfilTriomphes(membership: DestinyMembership): Promise<unknown> {
  const accessToken = await obtenirAccessTokenValide();
  const reponse = await fetch(
    `${BUNGIE_API_ROOT}/Destiny2/${membership.membershipType}/Profile/${membership.membershipId}/?components=900`,
    { headers: { "X-API-Key": bungieConfig.apiKey, Authorization: `Bearer ${accessToken}` } }
  );
  if (!reponse.ok) throw new Error(`Récupération des triomphes échouée (${reponse.status})`);
  const enveloppe = await reponse.json();
  if (enveloppe.ErrorCode !== 1 || enveloppe.Response === undefined) {
    throw new Error(`Bungie a refusé la récupération des triomphes (${enveloppe.ErrorCode ?? "?"}/${enveloppe.ErrorStatus ?? "Unknown"}) : ${enveloppe.Message || "réponse sans données"}`);
  }
  return enveloppe;
}
