// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-2) - contexte d'ouverture de l'aide ; la Modale gère déjà le focus initial et son retour.
// EN: ADDED - help-opening context; the modal already handles initial focus and focus restoration.
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { IdRubrique } from "../data/aide";
import type { CodeDefaut } from "../lib/codesDefaut";
import FenetreAide from "./FenetreAide";

export type CibleAide = { rubrique: IdRubrique } | { lexique: string } | { fiche: CodeDefaut };

const ContexteAide = createContext<(cible?: CibleAide) => void>(() => undefined);

export function AideProvider({ children }: { children: ReactNode }) {
  const [cible, setCible] = useState<CibleAide | null>(null);
  const ouvrir = useCallback((nouvelleCible?: CibleAide) => {
    setCible(nouvelleCible ?? { rubrique: "score" });
  }, []);
  const fermer = useCallback(() => setCible(null), []);

  return (
    <ContexteAide.Provider value={ouvrir}>
      {children}
      {cible && <FenetreAide cible={cible} onFermer={fermer} />}
    </ContexteAide.Provider>
  );
}

export function useAide(): { ouvrir: (cible?: CibleAide) => void } {
  const ouvrir = useContext(ContexteAide);
  return { ouvrir };
}
