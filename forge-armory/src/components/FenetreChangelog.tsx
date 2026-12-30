// FR : ⚠️f AJOUT (04/12/2026, TODO §33, SPEC-CHANGELOG-2026-12-04) - fenêtre « Changelog » : bouton en bas de page (à côté de « Crédits »), MÊME composant pour le site et le logiciel installé. Le contenu est le fichier `CHANGELOG.md` EMBARQUÉ au build (import `?raw`, aucune requête réseau), rendu par le moteur pur `lib/changelog.ts` (markdown-lite : titres, sections, gras, listes, citations). Patron de la fenêtre « Crédits » (overlay cliquable, role=dialog, aria-modal, défilement interne).
// EN: the in-app CHANGELOG window; the file is bundled at build time and rendered by the pure markdown-lite engine.
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie, C3 corrections chasse) - #1 : portail dans document.body et zIndex 1100 pour passer au-dessus de la fenêtre d'origine, sans changer l'apparence.
// EN: CHANGED - bug-hunt #1: portal into document.body and zIndex 1100 to stack above the originating window, without changing appearance.
import { useRef } from "react";   // ⚠️ AJOUT (12/12/2026, lot A, A8) : ref de la boîte dialogue.
import { createPortal } from "react-dom";
import { useDialogueClavier } from "../lib/useDialogueClavier";   // ⚠️ AJOUT (12/12/2026, lot A, A8) : clavier de la fenêtre (Échap, boucle Tab, focus rendu). / EN: window keyboard handling.
import { analyserChangelog, segmentsGras } from "../lib/changelog";
import contenuChangelog from "../../CHANGELOG.md?raw";

interface Props {
  onFermer: () => void;
}

/** FR : rend un texte avec ses segments gras. / EN: render text with bold segments. */
function TexteAvecGras({ texte }: { texte: string }) {
  return (
    <>
      {segmentsGras(texte).map((s, i) =>
        s.gras ? <strong key={i}>{s.texte}</strong> : <span key={i}>{s.texte}</span>,
      )}
    </>
  );
}

export default function FenetreChangelog({ onFermer }: Props) {
  const blocs = analyserChangelog(contenuChangelog);
  // FR : ⚠️ AJOUT (12/12/2026, lot A, A8) - boîte au clavier : Échap ferme, boucle Tab, focus rendu au bouton « Changelog » (document.activeElement au montage). / EN: keyboard dialog (Escape, Tab cycling, focus back).
  const refBoite = useRef<HTMLDivElement>(null);
  useDialogueClavier(refBoite, onFermer);
  const contenu = (
    <div onClick={onFermer} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100 }}>
      <div ref={refBoite} role="dialog" aria-modal="true" aria-label="Changelog" data-changelog="" onClick={(e) => e.stopPropagation()} style={{ background: "#12151c", border: "1px solid #3a3f4b", borderRadius: 10, padding: "1rem 1.2rem", width: "min(40rem, 92vw)", maxHeight: "80vh", overflowY: "auto", color: "var(--fa-texte)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
          <h2 style={{ fontSize: "1rem", margin: 0 }}>Changelog</h2>
          <button type="button" data-fermer-changelog="" onClick={onFermer} aria-label="Fermer le Changelog" style={{ fontSize: "0.8rem", background: "none", border: "none", color: "#9a968a", cursor: "pointer", minWidth: "1.5rem", minHeight: "1.5rem", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>   {/* ⚠️ CHANGÉ (12/12/2026, lot A, A11.3) : cible 24 px. */}✕</button>
        </div>
        <div style={{ marginTop: "0.6rem" }}>
          {blocs.map((b, i) => {
            if (b.type === "titre") return <h3 key={i} style={{ fontSize: "0.95rem", margin: "0.2rem 0 0.5rem" }}><TexteAvecGras texte={b.texte} /></h3>;
            if (b.type === "section") return <h4 key={i} style={{ fontSize: "0.85rem", margin: "0.8rem 0 0.3rem", color: "#e8c547" }}><TexteAvecGras texte={b.texte} /></h4>;
            if (b.type === "citation") return <p key={i} style={{ fontSize: "0.8rem", color: "#9a968a", borderLeft: "2px solid #3a3f4b", paddingLeft: "0.6rem", margin: "0.3rem 0" }}>{b.lignes.map((l, j) => (<span key={j}><TexteAvecGras texte={l} />{j < b.lignes.length - 1 ? " " : ""}</span>))}</p>;
            if (b.type === "liste") return <ul key={i} style={{ fontSize: "0.8rem", color: "var(--fa-texte-2)", margin: "0.3rem 0 0.6rem", paddingLeft: "1.2rem" }}>{b.items.map((item, j) => (<li key={j} style={{ marginBottom: "0.25rem" }}><TexteAvecGras texte={item} /></li>))}</ul>;
            return <p key={i} style={{ fontSize: "0.8rem", color: "var(--fa-texte-2)", margin: "0.3rem 0" }}><TexteAvecGras texte={b.texte} /></p>;
          })}
        </div>
      </div>
    </div>
  );
  return typeof document === "undefined" ? contenu : createPortal(contenu, document.body);
}
