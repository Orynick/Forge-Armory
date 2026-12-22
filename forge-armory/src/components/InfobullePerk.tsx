import { cloneElement, type FocusEvent, type MouseEvent, type ReactElement, type ReactNode } from "react";
import {
  basculerInfobulle,
  estEcranTactile,
  memoriserPointeurInfobulle,
  programmerFermetureInfobulle,
  programmerOuvertureInfobulle,
  surBlurInfobulle,
  surFocusInfobulle,
  type ContenuInfobulle,
  type ContenuPerkInfobulle,
} from "./InfobulleGlobale";

export type { ContenuPerkInfobulle, VersionAmelioreeInfobulle } from "./InfobulleGlobale";

interface PropsDeclencheur {
  "aria-describedby"?: string;
  "data-infobulle-declencheur"?: string;
  tabIndex?: number;
  onMouseEnter?: (evenement: MouseEvent<HTMLElement>) => void;
  onMouseLeave?: (evenement: MouseEvent<HTMLElement>) => void;
  onFocus?: (evenement: FocusEvent<HTMLElement>) => void;
  onBlur?: (evenement: FocusEvent<HTMLElement>) => void;
}

interface PropsInfobullePerk {
  children: ReactElement<PropsDeclencheur>;
  perk?: ContenuPerkInfobulle;
  texte?: ReactNode;
}

export default function InfobullePerk({ children, perk, texte }: PropsInfobullePerk) {
  const tactile = estEcranTactile();
  const contenu: ContenuInfobulle = { perk, texte };
  const props: PropsDeclencheur = {
    ...(!tactile ? { "data-infobulle-declencheur": "" } : {}),
    onMouseEnter: (evenement) => {
      children.props.onMouseEnter?.(evenement);
      programmerOuvertureInfobulle(evenement.currentTarget, contenu);
    },
    onMouseLeave: (evenement) => {
      children.props.onMouseLeave?.(evenement);
      programmerFermetureInfobulle(evenement.currentTarget);
    },
    onFocus: (evenement) => {
      children.props.onFocus?.(evenement);
      surFocusInfobulle(evenement.currentTarget, evenement.target, contenu);
    },
    onBlur: (evenement) => {
      children.props.onBlur?.(evenement);
      surBlurInfobulle(evenement.currentTarget, evenement.relatedTarget);
    },
    ...(typeof children.type === "string" && children.type !== "button" && children.props.tabIndex === undefined ? { tabIndex: 0 } : {}),
  };
  const declencheur = cloneElement(children, props);
  if (!tactile) return declencheur;
  return (
    <span className="fa-infobulle-declencheur" data-infobulle-declencheur="">
      {declencheur}
      <button
        type="button"
        className="fa-infobulle-i"
        data-infobulle-i=""
        tabIndex={-1}
        aria-label={perk ? `Lire la description de ${perk.nom}` : "Lire la description"}
        onPointerDown={(evenement) => {
          const element = evenement.currentTarget.previousElementSibling as HTMLElement | null;
          if (element) memoriserPointeurInfobulle(element);
        }}
        onClick={(evenement) => {
          const element = evenement.currentTarget.previousElementSibling as HTMLElement | null;
          if (element) basculerInfobulle(element, contenu);
        }}
      >
        i
      </button>
    </span>
  );
}
