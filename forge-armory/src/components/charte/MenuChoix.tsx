// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) - menu à puces réutilisable, sans portail, avec choix simple/multiple et navigation clavier. / EN: ⚠️ ADDED - reusable chip menu, without portal, with single/multiple choice and keyboard navigation.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as KeyboardEventReact, type ReactElement } from "react";
import BoutonEquerre from "./BoutonEquerre";

export interface OptionChoix { valeur: string; libelle: string }
export interface PropsMenuChoix {
  id: string;
  libelle: string;
  options: OptionChoix[];
  valeurs: string[];
  onChanger: (valeurs: string[]) => void;
  multiple?: boolean;
  valeurNeutre?: string;
  afficherLibelle?: boolean;
  taille?: "standard" | "compacte";
  ariaLabel?: string;
}

const EVENEMENT_LISTE_OUVERTE = "forge-armory-liste-ouverte";

// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) - annonce une liste pour fermer toutes les autres pièces de la page. / EN: ⚠️ ADDED - announces a list so every other charter piece closes.
export function annoncerListeOuverte(id: string): void {
  window.dispatchEvent(new CustomEvent(EVENEMENT_LISTE_OUVERTE, { detail: id }));
}

// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) - abonne une pièce à l'ouverture des autres listes. / EN: ⚠️ ADDED - subscribes a piece to other lists opening.
export function useListeUnique(id: string, fermer: () => void): void {
  useEffect(() => {
    const recevoir = (evenement: Event) => {
      if ((evenement as CustomEvent<string>).detail !== id) fermer();
    };
    window.addEventListener(EVENEMENT_LISTE_OUVERTE, recevoir);
    return () => window.removeEventListener(EVENEMENT_LISTE_OUVERTE, recevoir);
  }, [id, fermer]);
}

export default function MenuChoix({ id, libelle, options, valeurs, onChanger, multiple = false, valeurNeutre, afficherLibelle = true, taille = "standard", ariaLabel }: PropsMenuChoix): ReactElement {
  const [ouvert, setOuvert] = useState(false);
  const conteneurRef = useRef<HTMLDivElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const listeRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const focusClavier = useRef(false);
  const fermer = useCallback(() => setOuvert(false), []);
  useListeUnique(id, fermer);

  const focusOption = useCallback((index: number) => {
    if (options.length === 0) return;
    const cible = Math.max(0, Math.min(index, options.length - 1));
    optionsRef.current[cible]?.focus();
  }, [options.length]);

  const positionnerListe = useCallback(() => {
    const liste = listeRef.current;
    if (!liste) return;
    liste.style.left = "0px";
    const rectangle = liste.getBoundingClientRect();
    const marge = 16;
    let decalage = 0;
    if (rectangle.right > window.innerWidth - marge) decalage = window.innerWidth - marge - rectangle.right;
    if (rectangle.left + decalage < marge) decalage = marge - rectangle.left;
    liste.style.left = `${decalage}px`;
  }, []);

  useLayoutEffect(() => {
    if (!ouvert) return;
    positionnerListe();
    if (focusClavier.current) {
      const selectionnee = options.findIndex((option) => valeurs.includes(option.valeur));
      focusOption(selectionnee >= 0 ? selectionnee : 0);
      focusClavier.current = false;
    }
  }, [ouvert, focusOption, options, positionnerListe, valeurs]);

  useEffect(() => {
    if (!ouvert) return;
    const clicAilleurs = (evenement: PointerEvent) => {
      if (!conteneurRef.current?.contains(evenement.target as Node)) fermer();
    };
    const clavier = (evenement: KeyboardEvent) => {
      if (evenement.key !== "Escape") return;
      evenement.preventDefault();
      evenement.stopPropagation();
      fermer();
      boutonRef.current?.focus();
    };
    const redimensionnement = () => positionnerListe();
    // FR : ⚠️ CHANGÉ (24/12/2026, C2-2, relecture Claude PR #144) - focusout natif : ferme dès que relatedTarget est hors du conteneur. / EN: ⚠️ CHANGED - native focusout: close when relatedTarget is outside the container.
    const focusDehors = (evenement: FocusEvent) => {
      const cible = evenement.relatedTarget;
      if (!(cible instanceof Node) || !conteneurRef.current?.contains(cible)) fermer();
    };
    document.addEventListener("pointerdown", clicAilleurs);
    window.addEventListener("keydown", clavier, true);
    window.addEventListener("resize", redimensionnement);
    conteneurRef.current?.addEventListener("focusout", focusDehors);
    return () => {
      document.removeEventListener("pointerdown", clicAilleurs);
      window.removeEventListener("keydown", clavier, true);
      window.removeEventListener("resize", redimensionnement);
      conteneurRef.current?.removeEventListener("focusout", focusDehors);
    };
  }, [ouvert, fermer, positionnerListe]);

  const ouvrir = (clavier: boolean) => {
    focusClavier.current = clavier;
    setOuvert(true);
    annoncerListeOuverte(id);
  };

  // FR : ⚠️ CHANGÉ (24/12/2026, C2-2, relecture Claude PR #144) - en choix multiple, la valeur neutre est exclusive et revient quand la dernière valeur active est retirée. / EN: ⚠️ CHANGED - in multiple choice, the neutral value is exclusive and returns when the last active value is removed.
  const choisir = (option: OptionChoix) => {
    if (multiple) {
      if (valeurNeutre !== undefined && option.valeur === valeurNeutre) {
        onChanger([valeurNeutre]);
        return;
      }
      const actives = valeurNeutre === undefined ? valeurs : valeurs.filter((valeur) => valeur !== valeurNeutre);
      const suivantes = actives.includes(option.valeur) ? actives.filter((valeur) => valeur !== option.valeur) : [...actives, option.valeur];
      onChanger(valeurNeutre !== undefined && suivantes.length === 0 ? [valeurNeutre] : suivantes);
      return;
    }
    onChanger([option.valeur]);
    fermer();
    boutonRef.current?.focus();
  };

  const clavierBouton = (evenement: KeyboardEventReact<HTMLButtonElement>) => {
    if (!ouvert && (evenement.key === "Enter" || evenement.key === " " || evenement.key === "ArrowDown" || evenement.key === "ArrowUp")) {
      evenement.preventDefault();
      ouvrir(true);
      return;
    }
    if (ouvert && (evenement.key === "ArrowDown" || evenement.key === "ArrowUp")) {
      evenement.preventDefault();
      focusOption(evenement.key === "ArrowDown" ? 0 : options.length - 1);
    }
  };

  const clavierOption = (evenement: KeyboardEventReact<HTMLButtonElement>, index: number) => {
    if (evenement.key === "ArrowDown" || evenement.key === "ArrowRight") {
      evenement.preventDefault(); focusOption(index + 1);
    } else if (evenement.key === "ArrowUp" || evenement.key === "ArrowLeft") {
      evenement.preventDefault(); focusOption(index - 1);
    } else if (evenement.key === "Home") {
      evenement.preventDefault(); focusOption(0);
    } else if (evenement.key === "End") {
      evenement.preventDefault(); focusOption(options.length - 1);
    } else if (evenement.key === "Enter" || evenement.key === " ") {
      evenement.preventDefault(); choisir(options[index]);
    } else if (evenement.key === "Tab") {
      fermer();
    } else if (evenement.key === "Escape") {
      evenement.preventDefault(); evenement.stopPropagation(); fermer(); boutonRef.current?.focus();
    }
  };

  const nonNeutres = valeurNeutre === undefined ? valeurs : valeurs.filter((valeur) => valeur !== valeurNeutre);
  const actif = valeurNeutre !== undefined && nonNeutres.length > 0;
  const fleche = ouvert ? "▴" : "▾";
  let texteBouton: string;
  if (valeurNeutre !== undefined && nonNeutres.length === 0 && afficherLibelle) {
    texteBouton = `${libelle} ${fleche}`;
  } else {
    const valeursAffichees = nonNeutres.length > 0 ? nonNeutres : (valeurs.length > 0 ? valeurs : (valeurNeutre !== undefined ? [valeurNeutre] : []));
    const libelles = valeursAffichees.map((valeur) => options.find((option) => option.valeur === valeur)?.libelle ?? valeur);
    const suffixe = multiple && libelles.length > 1 ? ` + ${libelles.length - 1}` : "";
    const valeurTexte = libelles.length > 0 ? `${libelles[0]}${suffixe}` : libelle;
    texteBouton = `${afficherLibelle && libelles.length > 0 ? `${libelle} : ` : ""}${valeurTexte} ${fleche}`;
  }

  return (
    <div ref={conteneurRef} className="fa-menu-choix" data-menu-choix={id} data-menu-ouvert={ouvert ? "true" : undefined}>
      <button
        ref={boutonRef}
        type="button"
        className={["fa-eq", taille === "compacte" ? "fa-eq--compacte" : "", actif ? "fa-eq--actif" : ""].filter(Boolean).join(" ")}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-label={ariaLabel ?? libelle}
        onClick={() => (ouvert ? fermer() : ouvrir(false))}
        onKeyDown={clavierBouton}
      >
        <span className="fa-menu-choix__texte">{texteBouton}</span>
      </button>
      {ouvert && (
        <div ref={listeRef} className="fa-encart fa-encart--compact fa-menu-choix__liste" role="listbox" aria-multiselectable={multiple ? true : undefined}>
          <div className="fa-menu-choix__options">
            {options.map((option, index) => {
              const selectionnee = valeurs.includes(option.valeur);
              return (
                <button
                  key={option.valeur}
                  ref={(element) => { optionsRef.current[index] = element; }}
                  type="button"
                  className={`fa-encart fa-carte fa-carte--compacte${selectionnee ? " selectionnee" : ""}`}
                  role="option"
                  aria-selected={selectionnee}
                  data-option={option.valeur}
                  data-index={index}
                  tabIndex={-1}
                  onClick={() => choisir(option)}
                  onKeyDown={(evenement) => clavierOption(evenement, index)}
                >
                  {option.libelle}
                </button>
              );
            })}
          </div>
          {multiple && (
            <div className="fa-menu-choix__pied">
              <span>Plusieurs choix possibles · Échap ou clic ailleurs ferme le menu</span>
              <BoutonEquerre taille="compacte" data-tout-deselectionner onClick={() => onChanger(valeurNeutre !== undefined ? [valeurNeutre] : [])}>Tout désélectionner</BoutonEquerre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
