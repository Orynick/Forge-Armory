// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3) - MESSAGE DE PRÉREQUIS : chaque vue qui ne peut pas s'afficher faute de connexion ou de Manifest le dit avec UN BOUTON qui lance l'action (et « patientez » pendant un chargement, jamais « chargez »). Le composant lit l'état dans `PrerequisContext` (fourni par DashboardPage ; dans les pages de test, sans fournisseur, il n'y a donc jamais de bouton). Une ligne par prérequis manquant, compte d'abord, Manifest ensuite ; `null` si aucun ne manque.
// EN: ADDED - prerequisite message with the action button; reads state from PrerequisContext.
import { createContext, useContext, type CSSProperties } from "react";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur) : boutons d'action en BoutonEquerre (charte). / EN: action buttons as charter BoutonEquerre.

export type EtatCompte = "inconnu" | "deconnecte" | "lecture" | "non-lu" | "pret";
export type EtatManifest = { etat: "absent" | "en-cours" | "pret" | "erreur"; etape: string | null; erreur: string | null };
export interface EtatPrerequis {
  compte: EtatCompte;
  manifest: EtatManifest;
  seConnecter?: () => void;
  lireCompte?: () => void;
  chargerManifest?: () => void;
}
export const ETAT_PREREQUIS_PAR_DEFAUT: EtatPrerequis = {
  compte: "inconnu",
  manifest: { etat: "absent", etape: null, erreur: null },
};
export const PrerequisContext: React.Context<EtatPrerequis> = createContext(ETAT_PREREQUIS_PAR_DEFAUT);

const STYLE_LIGNE: CSSProperties = { margin: "0 0 0.4rem", fontSize: "0.85rem" };
const COULEUR_ALERTE = "#e0c080";
// ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - gris #b7b3a8 → var(--fa-texte-2). / EN: grey → charter secondary text.
const COULEUR_ATTENTE = "var(--fa-texte-2)";
const STYLE_BOUTON: CSSProperties = { fontSize: "0.85rem", marginLeft: "0.3rem", minHeight: "1.5rem" };   // ⚠️ CHANGÉ (12/12/2026, lot A, A11.3 revue) : cible 24 px.

export default function MessagePrerequis(props: {
  compteManquant?: boolean;
  manifestManquant?: boolean;
  quoi: string;
  style?: CSSProperties;
}): React.JSX.Element | null {
  const etat = useContext(PrerequisContext);
  const lignes: React.JSX.Element[] = [];

  if (props.compteManquant) {
    const c = etat.compte;
    if (c === "inconnu" || c === "deconnecte") {
      lignes.push(
        <p key="compte" data-prerequis="compte" style={{ ...STYLE_LIGNE, color: COULEUR_ALERTE, ...props.style }}>
          ⚠️ Vous n'êtes pas connecté à Bungie. Connectez-vous pour {props.quoi}.
          {etat.seConnecter && <BoutonEquerre type="button" data-prerequis-action="se-connecter" style={STYLE_BOUTON} onClick={etat.seConnecter}>Se connecter</BoutonEquerre>}
        </p>
      );
    } else if (c === "lecture") {
      lignes.push(
        <p key="compte" data-prerequis="compte" style={{ ...STYLE_LIGNE, color: COULEUR_ATTENTE, ...props.style }}>
          ⏳ Lecture de votre compte Bungie en cours… Patientez : cette partie s'affichera toute seule.
        </p>
      );
    } else {
      // "non-lu" ou "pret" (instant de transition) : le compte doit être lu
      lignes.push(
        <p key="compte" data-prerequis="compte" style={{ ...STYLE_LIGNE, color: COULEUR_ALERTE, ...props.style }}>
          ⚠️ Votre compte Bungie n'a pas encore été lu. Il faut le lire pour {props.quoi}.
          {etat.lireCompte && <BoutonEquerre type="button" data-prerequis-action="lire-compte" style={STYLE_BOUTON} onClick={etat.lireCompte}>Lire mon compte</BoutonEquerre>}
        </p>
      );
    }
  }

  if (props.manifestManquant) {
    const m = etat.manifest;
    if (m.etat === "absent") {
      lignes.push(
        <p key="manifest" data-prerequis="manifest" style={{ ...STYLE_LIGNE, color: COULEUR_ALERTE, ...props.style }}>
          ⚠️ Manifest pas encore chargé : ce sont les données du jeu, nécessaires pour {props.quoi}.
          {etat.chargerManifest && <BoutonEquerre type="button" data-prerequis-action="charger-manifest" style={STYLE_BOUTON} onClick={etat.chargerManifest}>Charger les données du jeu</BoutonEquerre>}
        </p>
      );
    } else if (m.etat === "en-cours" || m.etat === "pret") {
      lignes.push(
        <p key="manifest" data-prerequis="manifest" style={{ ...STYLE_LIGNE, color: COULEUR_ATTENTE, ...props.style }}>
          ⏳ Chargement des données du jeu en cours{m.etape ? ` (${m.etape})` : ""}. Patientez : cette partie s'affichera toute seule.
        </p>
      );
    } else {
      lignes.push(
        <p key="manifest" data-prerequis="manifest" style={{ ...STYLE_LIGNE, color: COULEUR_ALERTE, ...props.style }}>
          ⚠️ Le chargement des données du jeu a échoué : {m.erreur}
          {etat.chargerManifest && <BoutonEquerre type="button" data-prerequis-action="charger-manifest" style={STYLE_BOUTON} onClick={etat.chargerManifest}>Réessayer</BoutonEquerre>}
        </p>
      );
    }
  }

  if (lignes.length === 0) return null;
  return <>{lignes}</>;
}
