// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.3) - pastille d'état à équerres (`fa-pastille`), indicateur visuel qui n'est PAS un bouton (pas de survol, pas de clic). / EN: corner-bracket status pill, not a button.
import type { ReactElement, ReactNode } from "react";

export type EtatPastille = "pret" | "en-cours" | "perime" | "simule" | "erreur" | "attente";

export default function PastilleEtat({ etat, children, titre }: { etat: EtatPastille; children: ReactNode; titre?: string }): ReactElement {
  return (
    <span className={`fa-pastille fa-pastille--${etat}`} data-etat={etat} title={titre}>
      {children}
    </span>
  );
}
