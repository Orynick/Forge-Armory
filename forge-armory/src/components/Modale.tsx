// FR : ⚠️ AJOUT (01/10/2026, v0.3.0) - fenêtre modale commune aux nouvelles fenêtres des
// Loadouts (« Modifier... », « Exporter... », choix du personnage). Même habillage que la
// fiche « Voir » et la check-list (fond assombri, boîte centrée, z-index 1100) : Échap
// ferme TOUJOURS ; un clic sur le fond ferme seulement si `fermerSurFond` (à éviter pour
// une saisie : cliquer à côté ferait perdre le texte tapé).
// EN: ⚠️ ADDED - shared modal for the new Loadouts windows. Escape always closes; a
// backdrop click closes only with `fermerSurFond`.

import { ReactNode, useRef } from "react";
import { createPortal } from "react-dom";
import { useDialogueClavier } from "../lib/useDialogueClavier";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A8) : clavier de la fenêtre (Échap, boucle Tab, focus). / EN: window keyboard handling.
import { useVueVisible } from "./VueVisible";   // FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - visibilité de la vue propriétaire. / EN: owner-view visibility.
import BoutonAction from "./BoutonAction";

interface Props {
  titre: string;
  onFermer: () => void;
  children: ReactNode;
  /** FR : largeur maximale de la boîte, en px. / EN: max box width, px. */
  largeur?: number;
  fermerSurFond?: boolean;
  /** FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.4) - variante dorée pour les confirmations d'actions en jeu. / EN: gold variant for in-game action confirmations. */
  variante?: "standard" | "enjeu";
  /** FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.4) - actions du pied de la fenêtre. / EN: footer actions. */
  pied?: ReactNode;
  /** FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - remplace le bouton « Fermer » quand il est fourni ; absent, le DOM historique est inchangé. / EN: replaces the "Close" button when provided; when absent, the historical DOM is unchanged. */
  boutonFermer?: ReactNode;
}

// FR : ⚠️ RETIRÉ (22/10/2026, TODO §25) - la prop `apresTitre` (bouton « Accomplissements » à droite du titre de la modale Carrière, 21/10/2026) n'est plus utilisée : la modale Carrière est supprimée, remplacée par la page « Carrière » (onglet). L'en-tête redevient un simple titre + croix, comme avant le 21/10. / EN: `apresTitre` removed (the Career modal is gone).

export default function Modale({ titre, onFermer, children, largeur = 420, fermerSurFond = false, variante = "standard", pied, boutonFermer }: Props) {
  // FR : ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A8) - l'ancien écouteur window « Escape » est RETIRÉ : c'est `useDialogueClavier` qui gère Échap (pile de fenêtres) + Tab/Shift+Tab + focus. / EN: the old window "Escape" listener is REMOVED: `useDialogueClavier` handles Escape (window stack) + Tab cycling + focus.
  const refBoite = useRef<HTMLDivElement>(null);
  // FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - le clavier suit la visibilité de la vue, sans fermer ni réinitialiser la modale. / EN: keyboard handling follows view visibility without closing or resetting the modal.
  const visible = useVueVisible();
  useDialogueClavier(refBoite, onFermer, visible);

  // FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - seul le display du portail change ; position, z-index et montage sont conservés. / EN: only the portal's display changes; position, z-index and mounting are preserved.
  const contenu = (
    <div
      onClick={fermerSurFond ? onFermer : undefined}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(13,15,20,0.75)",
        zIndex: 1100,
        display: visible ? "flex" : "none",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      {/* ⚠️ CHANGÉ (15/12/2026, ergonomie lot B, B0.4) : encart à équerres (classe fa-encart de charte.css) à la place du fond/bordure inline ; titre en capitales + filet ; bouton « Fermer » dessiné. API inchangée sinon (ref, aria-modal, aria-label, useDialogueClavier, maxHeight, width). / EN: corner-bracket frame (fa-encart class) instead of inline background/border; capitalised title + rule line; drawn "Close" button. API otherwise unchanged. */}
      <div
        ref={refBoite}
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        onClick={(e) => e.stopPropagation()}
        className={variante === "enjeu" ? "fa-encart fa-encart--enjeu" : "fa-encart"}
        style={{
          width: `min(94vw, ${largeur}px)`,
          maxHeight: "88vh",
          overflowY: "auto",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
          <div>
            <h2 className="fa-encart__titre">{titre}</h2>
            <div className="fa-encart__ligne" />
          </div>
          {/* FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-4) - `boutonFermer` remplace uniquement le bouton, jamais les comportements Échap/fond. / EN: `boutonFermer` replaces only the button, never the Escape/backdrop behaviors. */}
          {boutonFermer !== undefined ? boutonFermer : <BoutonAction id="actions.fermer" libelle="Fermer" title="Fermer (Échap)" onClick={onFermer} hauteur="2.25rem" />}
        </div>
        <div style={{ marginTop: "1rem" }}>{children}</div>
        {pied && <div className="fa-encart__pied">{pied}</div>}
      </div>
    </div>
  );
  return typeof document === "undefined" ? contenu : createPortal(contenu, document.body);
}
