// FR : Menu déroulant AVEC ICÔNES, pour remplacer un <select style={{ minHeight: "1.5rem" }} > natif là où
// une icône par option a du sens (type d'arme, type d'armure, artefact...).
//
// Pourquoi ce composant existe : un <option> HTML ne peut afficher QUE du
// texte, jamais d'image ni de couleur - limite du navigateur, pas un choix
// de conception (voir TODO.md). Ce menu reproduit le comportement d'un
// <select style={{ minHeight: "1.5rem" }} > (un bouton fermé, un clic ouvre la liste, un choix la referme)
// avec du HTML normal pour chaque ligne, donc libre d'y mettre une icône.
//
// EN: Dropdown WITH ICONS, replacing a native <select style={{ minHeight: "1.5rem" }} > where a per-option
// icon makes sense. A native <option> can only show plain text - a browser
// limitation, not a design choice. This reproduces <select style={{ minHeight: "1.5rem" }} >'s behaviour with
// normal HTML per row, free to include an icon.

import { useEffect, useRef, useState, ReactNode } from "react";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur) : menus déroulants d'icônes en BoutonEquerre. / EN: icon dropdowns as BoutonEquerre.

export interface OptionMenuIcone {
  valeur: string;
  libelle: string;
  icone?: ReactNode;
  /**
   * FR : ⚠️ AJOUT (24/08/2026) - place l'icône APRÈS le libellé au lieu
   * d'avant (demande de l'utilisateur pour le sélecteur d'artefact : le nom
   * de l'artefact d'abord, ses compatibilités ensuite). Ajouté comme option
   * plutôt qu'en changeant l'ordre pour tout le monde : les autres menus
   * (type d'arme, anti-champion) sont plus lisibles avec l'icône devant,
   * qui sert de repère visuel avant la lecture.
   * EN: ⚠️ ADDED - places the icon AFTER the label instead of before. Added
   * as an option rather than flipping the order everywhere: the other menus
   * read better with the icon first, as a visual anchor.
   */
  iconeApres?: boolean;
}

interface Props {
  valeur: string;
  options: OptionMenuIcone[];
  onChanger: (valeur: string) => void;
  largeur?: string;
  placeholder?: string;
}

export default function MenuDerouantIcone({ valeur, options, onChanger, largeur = "170px", placeholder }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const optionActuelle = options.find((o) => o.valeur === valeur);

  // FR : ferme le menu au clic en dehors - comportement attendu d'un <select style={{ minHeight: "1.5rem" }} >.
  useEffect(() => {
    function fermerSiDehors(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("mousedown", fermerSiDehors);
    return () => document.removeEventListener("mousedown", fermerSiDehors);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative", width: largeur, flexShrink: 0 }}>
      <BoutonEquerre
        onClick={() => setOuvert((v) => !v)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: "0.35rem",
          textAlign: "left"}}  /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur, revue #101) - fontSize/padding/minHeight retirés (charte .fa-eq). / EN: fontSize/padding/minHeight removed (charter .fa-eq). */
      >
        {!optionActuelle?.iconeApres && optionActuelle?.icone}
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {optionActuelle?.libelle ?? placeholder ?? "—"}
        </span>
        {optionActuelle?.iconeApres && optionActuelle.icone}
        <span style={{ color: "#9a968a", fontSize: "0.75rem" }}>{ouvert ? "▲" : "▼"}</span>
      </BoutonEquerre>

      {ouvert && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 2px)",
            left: 0,
            right: 0,
            zIndex: 50,
            maxHeight: "260px",
            overflowY: "auto",
            background: "#161922",
            border: "1px solid #3a3f4b",
            borderRadius: 6,
            boxShadow: "0 8px 20px rgba(0,0,0,0.4)",
          }}
        >
          {options.map((opt) => (
            <BoutonEquerre
              key={opt.valeur}
              onClick={() => {
                onChanger(opt.valeur);
                setOuvert(false);
              }}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: "0.35rem",
                /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur, revue #101) - fontSize/padding/background retirés (charte .fa-eq). / EN: fontSize/padding/background removed (charter .fa-eq). */
                color: opt.valeur === valeur ? "var(--fa-texte)" : "var(--fa-texte-2)",  // ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - gris → variables charte. / EN: greys → charter variables.
                textAlign: "left",
              }}
            >
              {!opt.iconeApres && opt.icone}
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{opt.libelle}</span>
              {opt.iconeApres && opt.icone}
            </BoutonEquerre>
          ))}
        </div>
      )}
    </div>
  );
}
