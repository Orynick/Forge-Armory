// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B5.2) - ESPACE « COMPTE » (vue « compte », 5ᵉ onglet du sélecteur) : onglets de rubriques
// Carrière / Accomplissements / Connexion (`role="tablist"` « Rubriques du compte », vrais boutons `BoutonVue` du catalogue : selecteur.carriere-large,
// selecteur.accomplissements, selecteur.connexion-large — AUCUN repli BoutonEquerre, aucune modification de forgeAssetsComplement.ts). Carrière → <VueCarriere /> et
// Accomplissements → <VueAccomplissements /> INCHANGÉS. Connexion → <BlocRepliable id="connexion-compte"> (titre `blocs-repliables.connexion-compte` au catalogue) :
// ligne « {nomBungie} · {plateforme} · {N} personnage(s) lu(s) », BoutonAction « Déconnexion », <RappelAppliPC /> (site seulement) et <InterrupteurModeDiagnostic /> (RETIRÉ du
// pied de page de DashboardPage ; le composant garde SA PROPRE condition inchangée : propriétaire ou mode dev seulement). Non connecté → <MessagePrerequis compteManquant
// quoi="voir votre compte" />. Uniquement les composants de B0 et les classes de charte.css : aucun style inventé (les styles inline ci-dessous suivent la charte : tailles de
// texte et couleurs du thème, cibles ≥ 24 px). / EN: ACCOUNT space (5th tab): rubric tabs; Career/Achievements unchanged; Connection block with account line, Logout,
// PC-app reminder (web only) and the diagnostic switch (moved out of the footer, its own visibility condition unchanged).
import type { Database } from "sql.js";
import type { DestinyMembership, Personnage } from "../lib/bungie/api";
import { BlocRepliable, useBlocRepliable } from "./BlocRepliable";
import { BoutonVue } from "./BoutonsVuesCompte";
import BoutonAction from "./BoutonAction";
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (15/12/2026, lot B, B5.2) : repli non connecté. / EN: signed-out fallback.
import RappelAppliPC from "./RappelAppliPC";
import InterrupteurModeDiagnostic from "./InterrupteurModeDiagnostic";
import VueCarriere from "./VueCarriere";
import VueAccomplissements from "./VueAccomplissements";

export type RubriqueCompte = "carriere" | "accomplissements" | "connexion";

/** FR : nom de la plateforme selon `membershipType` (valeurs Bungie) : 1 « Xbox », 2 « PlayStation », 3 « Steam », 5 « Stadia », 6 « Epic Games », 10 « Demon », 254 « Bungie.net », autre « plateforme inconnue ». / EN: platform name from `membershipType`. */
export function plateformeDe(membershipType: number): string {
  switch (membershipType) {
    case 1: return "Xbox";
    case 2: return "PlayStation";
    case 3: return "Steam";
    case 5: return "Stadia";
    case 6: return "Epic Games";
    case 10: return "Demon";
    case 254: return "Bungie.net";
    default: return "plateforme inconnue";
  }
}

interface Props {
  rubrique: RubriqueCompte;
  onRubrique: (r: RubriqueCompte) => void;
  connecte: boolean;
  membership: DestinyMembership | null;
  nomBungie: string | null;
  personnages: Personnage[];
  profilComplet: unknown | null;
  profilTriomphes: unknown | null;
  db: Database | null;
  onDeconnexion: () => void;
}

export default function PageCompte({ rubrique, onRubrique, connecte, membership, nomBungie, personnages, profilComplet, profilTriomphes, db, onDeconnexion }: Props) {
  // FR : hook appelé AVANT tout retour anticipé (règles des hooks) ; le provider est monté dans App.tsx au-dessus de DashboardPage. / EN: hook before any early return (rules of hooks).
  const bloc = useBlocRepliable("connexion-compte");
  // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B5.2) : non connecté (ou compte pas encore lu) → message de prérequis A3, comme les autres vues protégées. / EN: signed out → A3 prerequisite message.
  if (!connecte || !membership) return <MessagePrerequis compteManquant quoi="voir votre compte" />;
  return (
    <div data-vue="compte" className="page-compte">
      <div role="tablist" aria-label="Rubriques du compte" data-rubriques-compte="" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center", margin: "0.5rem 0" }}>
        <BoutonVue cle="selecteur.carriere-large" libelle="Carrière" infobulle="Voir les statistiques d'usage de votre compte (lecture seule)" actif={rubrique === "carriere"} roleOnglet onClick={() => onRubrique("carriere")} />
        <BoutonVue cle="selecteur.accomplissements" libelle="Accomplissements" infobulle="Ouvrir les Accomplissements (Donjons / Triomphes)" actif={rubrique === "accomplissements"} roleOnglet onClick={() => onRubrique("accomplissements")} />
        <BoutonVue cle="selecteur.connexion-large" libelle="Connexion" infobulle="Votre compte Bungie et la déconnexion" actif={rubrique === "connexion"} roleOnglet onClick={() => onRubrique("connexion")} />
      </div>

      {rubrique === "carriere" && <VueCarriere membership={membership} profil={profilComplet} />}
      {rubrique === "accomplissements" && <VueAccomplissements profil={profilTriomphes} db={db} />}
      {rubrique === "connexion" && (
        <BlocRepliable id="connexion-compte" ouvert={bloc.ouvert} actif={bloc.actif} onBasculer={bloc.onBasculer} onActiver={bloc.onActiver}>
          {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B5.2, revue #95) : gris en dur #b7b3a8 → variable de la charte `var(--fa-texte-2)` (#9a968a, règle B11). / EN: hardcoded grey → charter variable. */}
          <p data-ligne-compte="" style={{ margin: "0 0 0.5rem", fontSize: "0.9rem", color: "var(--fa-texte-2)" }}>
            {nomBungie ?? membership.displayName} · {plateformeDe(membership.membershipType)} · {personnages.length} personnage(s) lu(s)
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
            <BoutonAction id="actions.deconnexion" libelle="Déconnexion" onClick={onDeconnexion} />
            {/* FR : ⚠️ AJOUT (15/12/2026, lot B, B5.2) : le rappel « Télécharger l'application » rejoint la rubrique Connexion (site seulement — le composant gère sa propre condition `__WEB__`). / EN: PC-app reminder moved here (web only, the component keeps its own `__WEB__` condition). */}
            <RappelAppliPC />
          </div>
          {/* FR : ⚠️ AJOUT (15/12/2026, lot B, B5.2) : l'interrupteur de diagnostic QUITTE le pied de page de DashboardPage pour la rubrique Connexion ; le composant garde SA PROPRE condition inchangée (estProprietaire() ou mode dev) — rien de diagnostic pour un autre compte. / EN: the diagnostic switch MOVES from the footer to the Connection rubric; its own visibility condition is unchanged. */}
          <InterrupteurModeDiagnostic />
        </BlocRepliable>
      )}
    </div>
  );
}
