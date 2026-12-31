// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - présentation en six écrans, avec visuels existants, clavier et choix de persistence.
// EN: ADDED - six-screen launch presentation, with existing visuals, keyboard and persistence choice.
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-4, relecture) - visuels compacts non coupés et focus initial sur l'action suivante.
// EN: CHANGED - compact unclipped visuals and initial focus on the next action.
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie, C3 corrections chasse) - #2 : Commencer utilise fa-eq--actif au lieu d'aria-pressed ; la couleur en ligne conserve le rendu actif malgré la spécificité du focus/survol.
// EN: CHANGED - bug-hunt #2: Start uses fa-eq--actif instead of aria-pressed; inline color preserves the active rendering despite focus/hover specificity.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Modale from "./Modale";
import BoutonEquerre from "./charte/BoutonEquerre";
import PastilleEtat from "./charte/PastilleEtat";
import { urlVisuel } from "../lib/visuelsForge";

const ECRANS = [
  {
    titre: "Connectez votre compte Bungie",
    texte: "Forge Armory lit vos personnages, votre inventaire et vos builds sur Bungie.net. Rien n'est modifié dans le jeu sans votre accord : chaque action en jeu passe par une fenêtre dorée de confirmation.",
  },
  {
    titre: "Les données du jeu",
    texte: "Au premier lancement, l'appli télécharge les données du jeu, environ 200 Mo, une seule fois. La pastille « Prêt » vous dit quand tout est chargé.",
  },
  {
    titre: "Composez votre build, le score suit",
    texte: "Choisissez vos armes, vos armures et votre doctrine dans Mon Build. Le score et les effets du build se mettent à jour à chaque changement, dans le panneau Résultat.",
  },
  {
    titre: "Simulez sans risque dans la Forge",
    texte: "Essayez d'autres perks et mods : ce qui est simulé est marqué en doré, et rien n'est modifié dans le jeu. « Revenir au roll réel » annule tout.",
  },
  {
    titre: "Gérez vos Load-outs",
    texte: "Enregistrez un build, retrouvez-le dans l'onglet Load-outs ou le tiroir à droite, rechargez-le dans Mon Build, équipez-le en jeu ou partagez-le.",
  },
  {
    titre: "En bonus, le Legendarium",
    texte: "Les légendes de Destiny 2 et le Grimoire de Destiny 1, à lire et à rechercher. Le bouton « ? Aide » vous ramène à cette présentation quand vous voulez.",
  },
] as const;

const STYLE_IMAGE: CSSProperties = { display: "block", maxWidth: "100%", maxHeight: "140px", width: "auto", height: "auto", objectFit: "contain" };
const STYLE_IMAGE_COMPACT: CSSProperties = { ...STYLE_IMAGE, maxHeight: "52px" };
const STYLE_FLECHE: CSSProperties = { color: "#8ff3ff", fontSize: "1.5rem", flex: "0 0 auto" };
function Fleche(): ReactNode {
  return <span aria-hidden="true" style={STYLE_FLECHE}>→</span>;
}
function Boite({ children }: { children: ReactNode }): ReactNode {
  return <span style={{ padding: "0.5rem 0.75rem", border: "1px solid #3a3f4b", borderRadius: 6, background: "#111823", color: "var(--fa-texte)", fontSize: "0.875rem", whiteSpace: "nowrap" }}>{children}</span>;
}

function VisuelEcran({ numero }: { numero: number }): ReactNode {
  if (numero === 1) return <img src={urlVisuel("actions.connexion-bungie")} alt="Connexion Bungie.net" style={STYLE_IMAGE} />;
  if (numero === 2) return <><PastilleEtat etat="en-cours">En cours</PastilleEtat><Fleche /><PastilleEtat etat="pret">Prêt</PastilleEtat></>;
  if (numero === 3) return <><img src={urlVisuel("selecteur.build-analyzer.repos")} alt="Build Analyzer" style={STYLE_IMAGE_COMPACT} /><Fleche /><Boite>Mon Build</Boite><Fleche /><Boite>93/100</Boite></>;
  if (numero === 4) return <><img src={urlVisuel("selecteur.forge.repos")} alt="Forge" style={STYLE_IMAGE_COMPACT} /><Fleche /><PastilleEtat etat="simule">Simulé</PastilleEtat></>;
  if (numero === 5) return <img src={urlVisuel("selecteur.loadouts.repos")} alt="Load-outs" style={STYLE_IMAGE} />;
  return <img src={urlVisuel("selecteur.legendarium.repos")} alt="Legendarium" style={STYLE_IMAGE} />;
}

interface Props {
  ecranDepart?: number;
  nePlusAfficherInitial: boolean;
  onFermer: (nePlusAfficher: boolean) => void;
}

export default function PresentationLancement({ ecranDepart = 1, nePlusAfficherInitial, onFermer }: Props) {
  const [ecran, setEcran] = useState(() => Math.min(6, Math.max(1, ecranDepart)));
  const [nePlusAfficher, setNePlusAfficher] = useState(nePlusAfficherInitial);
  const courant = ECRANS[ecran - 1];
  const fermer = () => onFermer(nePlusAfficher);

  useEffect(() => {
    const surTouche = (evenement: KeyboardEvent) => {
      if (evenement.key !== "ArrowLeft" && evenement.key !== "ArrowRight") return;
      const cible = evenement.target as HTMLElement | null;
      if (cible?.matches('input[type="checkbox"]')) return;
      evenement.preventDefault();
      const delta = evenement.key === "ArrowLeft" ? -1 : 1;
      setEcran((actuel) => Math.min(6, Math.max(1, actuel + delta)));
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, []);

  const pied = (
    <div data-pied-presentation="" style={{ display: "grid", gap: "0.75rem", width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem" }}>
        {ECRANS.map((_, index) => {
          const numero = index + 1;
          const actif = numero === ecran;
          return <span key={numero} role="img" aria-label={`Écran ${numero} sur 6`} aria-current={actif ? "step" : undefined} style={{ display: "inline-block", width: actif ? "1.5rem" : "0.5rem", height: "0.5rem", borderRadius: 999, background: actif ? "#8ff3ff" : "#3a3f4b" }} />;
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
        <label style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", minHeight: "22px", fontSize: "0.875rem", color: "var(--fa-texte)", cursor: "pointer" }}>
          <input type="checkbox" data-ne-plus-afficher="" checked={nePlusAfficher} onChange={(evenement) => setNePlusAfficher(evenement.target.checked)} />
          Ne plus afficher au démarrage
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginLeft: "auto" }}>
          {ecran > 1 && <BoutonEquerre type="button" onClick={() => setEcran((actuel) => actuel - 1)}>Précédent</BoutonEquerre>}
          {ecran < 6
            ? <BoutonEquerre type="button" data-suivant-presentation="" data-focus-initial="" onClick={() => setEcran((actuel) => actuel + 1)}>Suivant</BoutonEquerre>
            : <BoutonEquerre type="button" data-commencer-presentation="" data-focus-initial="" className="fa-eq--actif" style={{ color: "#8ff3ff" }} onClick={fermer}>Commencer</BoutonEquerre>}
        </div>
      </div>
    </div>
  );

  return (
    <Modale
      titre="Bienvenue dans Forge Armory"
      largeur={760}
      onFermer={fermer}
      boutonFermer={<BoutonEquerre type="button" data-passer-presentation="" onClick={fermer}>Passer la présentation</BoutonEquerre>}
      pied={pied}
    >
      <div data-presentation="" data-ecran={ecran}>
        <div data-visuel-presentation="" style={{ minHeight: "170px", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: "1rem", padding: "1rem", background: "#0d1118", border: "1px solid #1d2230", borderRadius: "6px" }}>
          <VisuelEcran numero={ecran} />
        </div>
        <h3 style={{ margin: "1rem 0 0.5rem", fontSize: "24px", lineHeight: 1.25, color: "var(--fa-texte)" }}>{courant.titre}</h3>
        <p style={{ margin: 0, fontSize: "15px", lineHeight: 1.5, color: "var(--fa-texte)" }}>{courant.texte}</p>
      </div>
    </Modale>
  );
}
