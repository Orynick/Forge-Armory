// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) - champ de recherche à étiquettes et suggestions, basé sur le module pur `lib/recherche/requete`. / EN: ⚠️ ADDED - tag-based search field and suggestions, based on the pure `lib/recherche/requete` module.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as KeyboardEventReact, type ReactElement } from "react";
import { decouperPourAffichage, recomposer, type CleCritere } from "../../lib/recherche/requete";
import { annoncerListeOuverte, useListeUnique } from "./MenuChoix";

export interface PropsChampRecherche {
  id: string;
  texte: string;
  onChanger: (texte: string) => void;
  clesPermises: readonly CleCritere[];
  placeholder: string;
  aide?: string;
  ariaLabel: string;
  suggestions?: (cle: CleCritere, debut: string) => Array<{ valeur: string; libelle: string }>;
}

interface ContexteSuggestion {
  cle: CleCritere;
  debut: string;
  prefixe: string;
  index: number;
}

function normaliserCle(cle: string): string {
  return cle.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function contexteDeSuggestion(saisie: string, clesPermises: readonly CleCritere[]): ContexteSuggestion | null {
  const correspondance = /(^|\s)([+-]?)([^:\s]+):([\p{L}\p{N}_-]{2,})$/u.exec(saisie);
  if (!correspondance) return null;
  const cle = clesPermises.find((candidate) => normaliserCle(candidate) === normaliserCle(correspondance[3]));
  if (!cle) return null;
  return { cle, debut: correspondance[4], prefixe: correspondance[2], index: correspondance.index + correspondance[1].length };
}

// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) - recompose en conservant l'espace qui termine un morceau, sinon le texte source ne pourrait jamais former l'étiquette suivante. / EN: ⚠️ ADDED - recomposes while preserving the space that completes a piece, otherwise the source text could never form the next tag.
function composerChamp(morceaux: readonly string[], saisie: string, conserverEspaceFinale: boolean): string {
  const recompose = recomposer(morceaux, saisie);
  return conserverEspaceFinale && recompose && !recompose.endsWith(" ") ? `${recompose} ` : recompose;
}

export default function ChampRecherche({ id, texte, onChanger, clesPermises, placeholder, aide, ariaLabel, suggestions }: PropsChampRecherche): ReactElement {
  const { etiquettes, saisie } = decouperPourAffichage(texte, clesPermises);
  const morceaux = etiquettes.map((etiquette) => etiquette.morceau);
  const [suggestionsFermees, setSuggestionsFermees] = useState(false);
  const conteneurRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listeRef = useRef<HTMLDivElement>(null);
  const suggestionsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const contexte = contexteDeSuggestion(saisie, clesPermises);
  const fermerSuggestions = useCallback(() => setSuggestionsFermees(true), []);
  useListeUnique(`${id}-suggestions`, fermerSuggestions);
  const listeSuggestions = contexte && !suggestionsFermees && suggestions ? suggestions(contexte.cle, contexte.debut) : [];
  const suggestionsVisibles = listeSuggestions.length > 0;
  const cleListe = listeSuggestions.map((suggestion) => suggestion.valeur).join("\u0000");

  useEffect(() => setSuggestionsFermees(false), [texte]);
  useEffect(() => {
    if (suggestionsVisibles) annoncerListeOuverte(`${id}-suggestions`);
  }, [id, cleListe, suggestionsVisibles]);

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
    if (suggestionsVisibles) positionnerListe();
  }, [suggestionsVisibles, cleListe, positionnerListe]);

  useEffect(() => {
    if (!suggestionsVisibles) return;
    const clicAilleurs = (evenement: PointerEvent) => {
      if (!conteneurRef.current?.contains(evenement.target as Node)) fermerSuggestions();
    };
    const clavier = (evenement: KeyboardEvent) => {
      if (evenement.key !== "Escape") return;
      evenement.preventDefault();
      evenement.stopPropagation();
      fermerSuggestions();
      inputRef.current?.focus();
    };
    const redimensionnement = () => positionnerListe();
    document.addEventListener("pointerdown", clicAilleurs);
    window.addEventListener("keydown", clavier, true);
    window.addEventListener("resize", redimensionnement);
    return () => {
      document.removeEventListener("pointerdown", clicAilleurs);
      window.removeEventListener("keydown", clavier, true);
      window.removeEventListener("resize", redimensionnement);
    };
  }, [suggestionsVisibles, fermerSuggestions, positionnerListe]);

  const focusSuggestion = (index: number) => {
    if (listeSuggestions.length === 0) return;
    const cible = Math.max(0, Math.min(index, listeSuggestions.length - 1));
    suggestionsRef.current[cible]?.focus();
  };

  const choisirSuggestion = (suggestion: { valeur: string; libelle: string }) => {
    if (!contexte) return;
    const valeur = /\s/.test(suggestion.valeur) ? `"${suggestion.valeur}"` : suggestion.valeur;
    const avant = saisie.slice(0, contexte.index).trim();
    const nouveauMorceau = `${contexte.prefixe}${contexte.cle}:${valeur}`;
    const nouvelleSaisie = `${avant ? `${avant} ` : ""}${nouveauMorceau} `;
    onChanger(composerChamp(morceaux, nouvelleSaisie, true));
    fermerSuggestions();
    inputRef.current?.focus();
  };

  const clavierInput = (evenement: KeyboardEventReact<HTMLInputElement>) => {
    if (evenement.key === "Backspace" && saisie.length === 0 && etiquettes.length > 0) {
      evenement.preventDefault();
      onChanger(composerChamp(morceaux.slice(0, -1), "", texte.endsWith(" ") && morceaux.length > 1));
      return;
    }
    if (evenement.key === "ArrowDown" && suggestionsVisibles) {
      evenement.preventDefault();
      focusSuggestion(0);
    } else if (evenement.key === "Escape" && suggestionsVisibles) {
      evenement.preventDefault();
      evenement.stopPropagation();
      fermerSuggestions();
    } else if (evenement.key === "Tab" && suggestionsVisibles) {
      fermerSuggestions();
    }
  };

  const clavierSuggestion = (evenement: KeyboardEventReact<HTMLButtonElement>, index: number) => {
    if (evenement.key === "ArrowDown" || evenement.key === "ArrowRight") {
      evenement.preventDefault(); focusSuggestion(index + 1);
    } else if (evenement.key === "ArrowUp" || evenement.key === "ArrowLeft") {
      evenement.preventDefault(); focusSuggestion(index - 1);
    } else if (evenement.key === "Home") {
      evenement.preventDefault(); focusSuggestion(0);
    } else if (evenement.key === "End") {
      evenement.preventDefault(); focusSuggestion(listeSuggestions.length - 1);
    } else if (evenement.key === "Enter" || evenement.key === " ") {
      evenement.preventDefault(); choisirSuggestion(listeSuggestions[index]);
    } else if (evenement.key === "Escape") {
      evenement.preventDefault(); evenement.stopPropagation(); fermerSuggestions(); inputRef.current?.focus();
    } else if (evenement.key === "Tab") {
      fermerSuggestions();
    }
  };

  // FR : ⚠️ CHANGÉ (24/12/2026, C2-2, relecture interne PR #144) - le × retire l'étiquette par index, sans supprimer une autre étiquette au libellé identique. / EN: ⚠️ CHANGED - the × removes a tag by index without deleting another tag with the same label.
  return (
    <div ref={conteneurRef} className="fa-champ-recherche" data-champ-recherche={id}>
      <div className="fa-champ-recherche__boite">
        {etiquettes.map((etiquette, index) => (
          <span key={etiquette.id} className="fa-encart fa-carte fa-carte--compacte fa-champ-recherche__etiquette" data-etiquette={etiquette.id}>
            <span className="fa-champ-recherche__libelle">{etiquette.libelle}</span>
            <button
              type="button"
              className="fa-champ-recherche__retirer"
              aria-label={`Retirer le critère ${etiquette.libelle}`}
              onClick={() => {
                onChanger(composerChamp(morceaux.filter((_, i) => i !== index), saisie, texte.endsWith(" ") && etiquettes.length > 1));
                inputRef.current?.focus();
              }}
            >×</button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={saisie}
          placeholder={placeholder}
          aria-label={ariaLabel}
          onChange={(evenement) => {
            setSuggestionsFermees(false);
            onChanger(composerChamp(morceaux, evenement.target.value, evenement.target.value.endsWith(" ")));
          }}
          onKeyDown={clavierInput}
        />
      </div>
      {aide && <div className="fa-champ-recherche__aide">{aide}</div>}
      {suggestionsVisibles && (
        <div ref={listeRef} className="fa-encart fa-encart--compact fa-champ-recherche__suggestions" role="listbox">
          <div className="fa-menu-choix__options">
            {listeSuggestions.map((suggestion, index) => (
              <button
                key={suggestion.valeur}
                ref={(element) => { suggestionsRef.current[index] = element; }}
                type="button"
                className="fa-encart fa-carte fa-carte--compacte"
                role="option"
                aria-selected={false}
                data-suggestion={suggestion.valeur}
                tabIndex={-1}
                onClick={() => choisirSuggestion(suggestion)}
                onKeyDown={(evenement) => clavierSuggestion(evenement, index)}
              >
                {suggestion.libelle}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
