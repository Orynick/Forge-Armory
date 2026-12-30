// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-2) - contexte d'ouverture de l'aide ; la Modale gère déjà le focus initial et son retour.
// EN: ADDED - help-opening context; the modal already handles initial focus and focus restoration.
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-4) - le fournisseur porte aussi présentation, nouveautés et Changelog, avec UNE fenêtre active (P2).
// EN: CHANGED - the provider also owns presentation, what's new and Changelog, with ONE active window (P2).
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { IdRubrique } from "../data/aide";
import type { CodeDefaut } from "../lib/codesDefaut";
import { ecrireEtatPresentation, lireEtatPresentation, versionCourte, type EtatPresentation } from "../lib/presentation";
import { sectionChangelog } from "../lib/aide/nouveautes";
import contenuChangelogDefaut from "../../CHANGELOG.md?raw";
import FenetreAide from "./FenetreAide";
import FenetreChangelog from "./FenetreChangelog";
import FenetreNouveautes from "./FenetreNouveautes";
import PresentationLancement from "./PresentationLancement";

export type CibleAide = { rubrique: IdRubrique } | { lexique: string } | { fiche: CodeDefaut };

export interface ValeurAide {
  ouvrir: (cible?: CibleAide) => void;
  ouvrirPresentation: (ecran?: number) => void;
  ouvrirNouveautes: () => void;
  ouvrirChangelog: () => void;
}

const sansEffet = () => undefined;
const ContexteAide = createContext<ValeurAide>({ ouvrir: sansEffet, ouvrirPresentation: sansEffet, ouvrirNouveautes: sansEffet, ouvrirChangelog: sansEffet });

type FenetreActive =
  | { type: "aide"; cible: CibleAide }
  | { type: "presentation"; ecran: number }
  | { type: "nouveautes"; section: string }
  | { type: "changelog" }
  | null;

interface PropsProvider {
  children: ReactNode;
  /** FR : ⚠️ AJOUT (30/12/2026, C3-4) - injection du faux CHANGELOG par l'entrée de test ; l'appli utilise le fichier embarqué. / EN: fake CHANGELOG injection for the test entry; the app uses the bundled file. */
  contenuChangelog?: string;
}

export function AideProvider({ children, contenuChangelog = contenuChangelogDefaut }: PropsProvider) {
  const [fenetre, setFenetre] = useState<FenetreActive>(null);
  const [etatPresentation, setEtatPresentation] = useState<EtatPresentation | null>(() => lireEtatPresentation());
  const version = versionCourte(__VERSION_APP__);

  const ouvrir = useCallback((nouvelleCible?: CibleAide) => {
    setFenetre({ type: "aide", cible: nouvelleCible ?? { rubrique: "score" } });
  }, []);
  const ouvrirPresentation = useCallback((ecran = 1) => {
    setFenetre({ type: "presentation", ecran });
  }, []);
  const ouvrirNouveautes = useCallback(() => {
    const section = sectionChangelog(contenuChangelog, versionCourte(__VERSION_APP__));
    if (section !== null) setFenetre({ type: "nouveautes", section });
  }, [contenuChangelog]);
  const ouvrirChangelog = useCallback(() => setFenetre({ type: "changelog" }), []);
  const fermerFenetre = useCallback(() => setFenetre(null), []);

  const fermerPresentation = useCallback((nePlusAfficher: boolean) => {
    const nouvelEtat: EtatPresentation = { nePlusAfficher, versionVue: version };
    ecrireEtatPresentation(nouvelEtat);
    setEtatPresentation(nouvelEtat);
    setFenetre(null);
  }, [version]);

  const enregistrerNouveautes = useCallback(() => {
    const nouvelEtat: EtatPresentation = { nePlusAfficher: etatPresentation?.nePlusAfficher ?? true, versionVue: version };
    ecrireEtatPresentation(nouvelEtat);
    setEtatPresentation(nouvelEtat);
  }, [etatPresentation, version]);
  const fermerNouveautes = useCallback(() => {
    enregistrerNouveautes();
    setFenetre(null);
  }, [enregistrerNouveautes]);
  const voirPresentationDepuisNouveautes = useCallback(() => {
    enregistrerNouveautes();
    setFenetre({ type: "presentation", ecran: 1 });
  }, [enregistrerNouveautes]);

  const valeur = useMemo<ValeurAide>(() => ({ ouvrir, ouvrirPresentation, ouvrirNouveautes, ouvrirChangelog }), [ouvrir, ouvrirPresentation, ouvrirNouveautes, ouvrirChangelog]);

  return (
    <ContexteAide.Provider value={valeur}>
      {children}
      {fenetre?.type === "aide" && <FenetreAide cible={fenetre.cible} onFermer={fermerFenetre} contenuChangelog={contenuChangelog} />}
      {fenetre?.type === "presentation" && (
        <PresentationLancement
          ecranDepart={fenetre.ecran}
          nePlusAfficherInitial={etatPresentation?.nePlusAfficher ?? true}
          onFermer={fermerPresentation}
        />
      )}
      {fenetre?.type === "nouveautes" && (
        <FenetreNouveautes
          version={version}
          section={fenetre.section}
          onFermer={fermerNouveautes}
          onVoirPresentation={voirPresentationDepuisNouveautes}
        />
      )}
      {fenetre?.type === "changelog" && <FenetreChangelog onFermer={fermerFenetre} />}
    </ContexteAide.Provider>
  );
}

export function useAide(): ValeurAide {
  return useContext(ContexteAide);
}
