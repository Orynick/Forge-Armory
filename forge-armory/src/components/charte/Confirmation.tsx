// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.5) - confirmation MAISON (fenêtre de l'appli à équerres via Modale), qui remplace window.confirm dans tout le lot B. Une seule demande à la fois. Échap / « Fermer » / « Annuler » → false ; le focus va sur « Annuler » à l'ouverture (data-focus-initial, géré par useDialogueClavier). / EN: in-app confirmation dialog (corner-bracket modal), replacing window.confirm across lot B. One request at a time. Escape / Close / Cancel → false; focus goes to Cancel on open.
import { createContext, useCallback, useContext, useState, type ReactElement, type ReactNode } from "react";
import Modale from "../Modale";
import BoutonEquerre from "./BoutonEquerre";
import BoutonAction, { type IdBoutonAction } from "../BoutonAction";

export interface OptionsConfirmation {
  titre: string;                 // ex. « Supprimer “Test 1” »
  message: ReactNode;            // ce qui va se passer
  libelleConfirmer: string;      // ex. « Supprimer », « Équiper en jeu »
  variante?: "standard" | "enjeu";
  /** FR : visuel dessiné pour le bouton de confirmation, s'il existe (ex. "actions.supprimer"). */
  visuelConfirmer?: IdBoutonAction;
}

type FnConfirmation = (options: OptionsConfirmation) => Promise<boolean>;

const ContexteConfirmation = createContext<FnConfirmation | null>(null);

export function ConfirmationProvider({ children }: { children: ReactNode }): ReactElement {
  const [demande, setDemande] = useState<(OptionsConfirmation & { repondre: (ok: boolean) => void }) | null>(null);

  const confirmer = useCallback<FnConfirmation>((options) => {
    return new Promise<boolean>((resolve) => {
      setDemande({ ...options, repondre: resolve });
    });
  }, []);

  const repondre = useCallback((ok: boolean) => {
    setDemande((d) => {
      d?.repondre(ok);
      return null;
    });
  }, []);

  return (
    <ContexteConfirmation.Provider value={confirmer}>
      {children}
      {demande && (
        <Modale
          titre={demande.titre}
          variante={demande.variante ?? "standard"}
          largeur={480}
          onFermer={() => repondre(false)}
          pied={
            <>
              <BoutonEquerre data-focus-initial="" onClick={() => repondre(false)}>Annuler</BoutonEquerre>
              {demande.visuelConfirmer ? (
                <BoutonAction id={demande.visuelConfirmer} libelle={demande.libelleConfirmer} onClick={() => repondre(true)} hauteur="2.25rem" />
              ) : (
                <BoutonEquerre variante={demande.variante ?? "standard"} onClick={() => repondre(true)}>{demande.libelleConfirmer}</BoutonEquerre>
              )}
            </>
          }
        >
          {demande.message}
        </Modale>
      )}
    </ContexteConfirmation.Provider>
  );
}

export function useConfirmation(): FnConfirmation {
  const fn = useContext(ContexteConfirmation);
  if (fn) return fn;
  // FR : hors fournisseur (pages de test) : on résout false, sans bloquer. / EN: outside the provider (test pages): resolve false, don't block.
  return () => {
    console.warn("Confirmation demandée hors ConfirmationProvider");
    return Promise.resolve(false);
  };
}
