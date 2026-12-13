// FR : ⚠️ AJOUT (01/10/2026, v0.3.0) - fenêtre modale commune aux nouvelles fenêtres des
// Loadouts (« Modifier... », « Exporter... », choix du personnage). Même habillage que la
// fiche « Voir » et la check-list (fond assombri, boîte centrée, z-index 1100) : Échap
// ferme TOUJOURS ; un clic sur le fond ferme seulement si `fermerSurFond` (à éviter pour
// une saisie : cliquer à côté ferait perdre le texte tapé).
// EN: ⚠️ ADDED - shared modal for the new Loadouts windows. Escape always closes; a
// backdrop click closes only with `fermerSurFond`.

import { ReactNode, useRef } from "react";
import { useDialogueClavier } from "../lib/useDialogueClavier";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A8) : clavier de la fenêtre (Échap, boucle Tab, focus). / EN: window keyboard handling.

interface Props {
  titre: string;
  onFermer: () => void;
  children: ReactNode;
  /** FR : largeur maximale de la boîte, en px. / EN: max box width, px. */
  largeur?: number;
  fermerSurFond?: boolean;
}

// FR : ⚠️ RETIRÉ (22/10/2026, TODO §25) - la prop `apresTitre` (bouton « Accomplissements » à droite du titre de la modale Carrière, 21/10/2026) n'est plus utilisée : la modale Carrière est supprimée, remplacée par la page « Carrière » (onglet). L'en-tête redevient un simple titre + croix, comme avant le 21/10. / EN: `apresTitre` removed (the Career modal is gone).

export default function Modale({ titre, onFermer, children, largeur = 420, fermerSurFond = false }: Props) {
  // FR : ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A8) - l'ancien écouteur window « Escape » est RETIRÉ : c'est `useDialogueClavier` qui gère Échap (pile de fenêtres) + Tab/Shift+Tab + focus. / EN: the old window "Escape" listener is REMOVED: `useDialogueClavier` handles Escape (window stack) + Tab cycling + focus.
  const refBoite = useRef<HTMLDivElement>(null);
  useDialogueClavier(refBoite, onFermer);

  return (
    <div
      onClick={fermerSurFond ? onFermer : undefined}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(13,15,20,0.75)",
        zIndex: 1100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        ref={refBoite}
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: `min(94vw, ${largeur}px)`,
          maxHeight: "88vh",
          overflowY: "auto",
          background: "#161922",
          border: "1px solid #3a3f4b",
          borderRadius: 10,
          padding: "1rem 1.25rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem", marginBottom: "0.6rem" }}>
          <strong style={{ fontSize: "0.95rem" }}>{titre}</strong>
          <button onClick={onFermer} title="Fermer (Échap)" style={{ background: "none", border: "none", color: "#9a968a", cursor: "pointer", fontSize: "1rem", minWidth: "1.5rem", minHeight: "1.5rem" }}>   {/* ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A11.3) : cible 24 px. / EN: 24px target. */}
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
