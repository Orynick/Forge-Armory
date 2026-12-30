// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) - panneau « Plus de filtres » dans le flux, avec lignes de puces et compteur de filtres actifs. / EN: ⚠️ ADDED - in-flow “More filters” panel, with chip rows and active-filter count.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as KeyboardEventReact, type ReactElement } from "react";
import { annoncerListeOuverte, useListeUnique, type OptionChoix } from "./MenuChoix";

export interface LigneFiltre {
  id: string;
  libelle: string;
  options: OptionChoix[];
  valeur: string;
  onChanger: (v: string) => void;
  valeurNeutre: string;
}
export interface PropsPlusDeFiltres { lignes: LigneFiltre[]; libelle?: string }

export default function PlusDeFiltres({ lignes, libelle = "Plus de filtres" }: PropsPlusDeFiltres): ReactElement {
  const [ouvert, setOuvert] = useState(false);
  const identifiant = `plus-de-filtres-${useId()}`;
  const conteneurRef = useRef<HTMLDivElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const optionsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const focusClavier = useRef(false);
  const fermer = useCallback(() => setOuvert(false), []);
  useListeUnique(identifiant, fermer);
  const options = lignes.flatMap((ligne) => ligne.options.map((option) => ({ ligne, option })));
  const actives = lignes.filter((ligne) => ligne.valeur !== ligne.valeurNeutre).length;

  const focusOption = useCallback((index: number) => {
    if (options.length === 0) return;
    const cible = Math.max(0, Math.min(index, options.length - 1));
    optionsRef.current[cible]?.focus();
  }, [options.length]);

  useLayoutEffect(() => {
    if (ouvert && focusClavier.current) {
      const selectionnee = options.findIndex(({ ligne, option }) => ligne.valeur === option.valeur);
      focusOption(selectionnee >= 0 ? selectionnee : 0);
      focusClavier.current = false;
    }
  }, [ouvert, focusOption, options]);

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
    // FR : ⚠️ CHANGÉ (24/12/2026, C2-2, relecture Claude PR #144) - focusout natif ferme le panneau quand relatedTarget sort du conteneur. / EN: ⚠️ CHANGED - native focusout closes the panel when relatedTarget leaves the container.
    const focusDehors = (evenement: FocusEvent) => {
      const cible = evenement.relatedTarget;
      if (!(cible instanceof Node) || !conteneurRef.current?.contains(cible)) fermer();
    };
    document.addEventListener("pointerdown", clicAilleurs);
    window.addEventListener("keydown", clavier, true);
    conteneurRef.current?.addEventListener("focusout", focusDehors);
    return () => {
      document.removeEventListener("pointerdown", clicAilleurs);
      window.removeEventListener("keydown", clavier, true);
      conteneurRef.current?.removeEventListener("focusout", focusDehors);
    };
  }, [ouvert, fermer]);

  const ouvrir = (clavier: boolean) => {
    focusClavier.current = clavier;
    setOuvert(true);
    annoncerListeOuverte(identifiant);
  };

  const clavierBouton = (evenement: KeyboardEventReact<HTMLButtonElement>) => {
    if (!ouvert && (evenement.key === "Enter" || evenement.key === " " || evenement.key === "ArrowDown" || evenement.key === "ArrowUp")) {
      evenement.preventDefault();
      ouvrir(true);
    } else if (ouvert && (evenement.key === "ArrowDown" || evenement.key === "ArrowUp")) {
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
      evenement.preventDefault();
      const { ligne, option } = options[index];
      ligne.onChanger(option.valeur);
    } else if (evenement.key === "Escape") {
      evenement.preventDefault(); evenement.stopPropagation(); fermer(); boutonRef.current?.focus();
    } else if (evenement.key === "Tab") {
      fermer();
    }
  };

  return (
    <div ref={conteneurRef} className="fa-plus-de-filtres" data-plus-de-filtres>
      <button
        ref={boutonRef}
        type="button"
        className={`fa-eq${actives > 0 ? " fa-eq--actif" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-label={libelle}
        onClick={() => (ouvert ? fermer() : ouvrir(false))}
        onKeyDown={clavierBouton}
      >
        {libelle}{actives > 0 ? ` (${actives})` : ""} {ouvert ? "▴" : "▾"}
      </button>
      {ouvert && (
        <div className="fa-encart fa-encart--compact fa-plus-de-filtres__panneau" role="listbox" aria-multiselectable="true">
          {lignes.map((ligne) => (
            <div key={ligne.id} className="fa-plus-de-filtres__ligne" data-ligne-filtre={ligne.id}>
              <span className="fa-plus-de-filtres__libelle">{ligne.libelle}</span>
              <div className="fa-menu-choix__options">
                {ligne.options.map((option) => {
                  const index = options.findIndex((candidate) => candidate.ligne === ligne && candidate.option === option);
                  const selectionnee = ligne.valeur === option.valeur;
                  return (
                    <button
                      key={option.valeur}
                      ref={(element) => { optionsRef.current[index] = element; }}
                      type="button"
                      className={`fa-encart fa-carte fa-carte--compacte${selectionnee ? " selectionnee" : ""}`}
                      role="option"
                      aria-selected={selectionnee}
                      data-option={option.valeur}
                      tabIndex={-1}
                      onClick={() => ligne.onChanger(option.valeur)}
                      onKeyDown={(evenement) => clavierOption(evenement, index)}
                    >
                      {option.libelle}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
