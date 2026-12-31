// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - fenêtre « Les nouveautés » et rendu partagé d'une section du CHANGELOG.
// EN: ADDED - "What's new" window and shared rendering of a CHANGELOG section.
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-4, relecture) - focus initial sur « C'est noté ».
// EN: CHANGED - initial focus on "Got it".
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie, C3 corrections chasse) - #2 : C'est noté utilise fa-eq--actif au lieu d'aria-pressed ; la couleur en ligne conserve le rendu actif malgré la spécificité du focus/survol.
// EN: CHANGED - bug-hunt #2: Got it uses fa-eq--actif instead of aria-pressed; inline color preserves the active rendering despite focus/hover specificity.
import type { ReactNode } from "react";
import Modale from "./Modale";
import BoutonEquerre from "./charte/BoutonEquerre";
import { analyserChangelog, segmentsGras } from "../lib/changelog";
import { versionCourte } from "../lib/presentation";

function TexteAvecGras({ texte }: { texte: string }): ReactNode {
  return <>{segmentsGras(texte).map((segment, index) => segment.gras ? <strong key={index}>{segment.texte}</strong> : <span key={index}>{segment.texte}</span>)}</>;
}

export function ContenuSectionChangelog({ section }: { section: string }): ReactNode {
  return (
    <div data-contenu-nouveautes="" style={{ fontSize: "14px", lineHeight: 1.5, color: "var(--fa-texte)" }}>
      {analyserChangelog(section).map((bloc, index) => {
        if (bloc.type === "titre") return <h3 key={index} style={{ margin: "0.4rem 0", fontSize: "16px", color: "var(--fa-texte)" }}><TexteAvecGras texte={bloc.texte} /></h3>;
        if (bloc.type === "section") return <h4 key={index} style={{ margin: "0.8rem 0 0.3rem", fontSize: "15px", color: "var(--fa-texte)" }}><TexteAvecGras texte={bloc.texte} /></h4>;
        if (bloc.type === "citation") return <p key={index} style={{ margin: "0.4rem 0", paddingLeft: "0.6rem", borderLeft: "2px solid #3a3f4b", fontSize: "14px", color: "var(--fa-texte-2)" }}>{bloc.lignes.map((ligne, i) => <span key={i}><TexteAvecGras texte={ligne} />{i < bloc.lignes.length - 1 ? " " : ""}</span>)}</p>;
        if (bloc.type === "liste") return <ul key={index} style={{ margin: "0.4rem 0 0.7rem", paddingLeft: "1.25rem", fontSize: "14px", color: "var(--fa-texte)" }}>{bloc.items.map((item, i) => <li key={i} style={{ marginBottom: "0.25rem" }}><TexteAvecGras texte={item} /></li>)}</ul>;
        return <p key={index} style={{ margin: "0.55rem 0", fontSize: "14px", color: "var(--fa-texte)" }}><TexteAvecGras texte={bloc.texte} /></p>;
      })}
    </div>
  );
}

interface Props {
  version: string;
  section: string;
  onFermer: () => void;
  onVoirPresentation: () => void;
}

export default function FenetreNouveautes({ version, section, onFermer, onVoirPresentation }: Props) {
  const pied = (
    <div data-pied-nouveautes="" style={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: "0.75rem" }}>
      <BoutonEquerre type="button" data-voir-presentation="" onClick={onVoirPresentation}>Voir toute la présentation</BoutonEquerre>
      <BoutonEquerre type="button" data-c-est-note="" data-focus-initial="" className="fa-eq--actif" style={{ color: "#8ff3ff" }} onClick={onFermer}>C'est noté</BoutonEquerre>
    </div>
  );
  return (
    <Modale titre={`Les nouveautés de la ${versionCourte(version)}`} largeur={620} onFermer={onFermer} fermerSurFond pied={pied}>
      <div data-nouveautes="">
        <ContenuSectionChangelog section={section} />
      </div>
    </Modale>
  );
}
