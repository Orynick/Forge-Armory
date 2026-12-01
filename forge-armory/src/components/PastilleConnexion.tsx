// FR : ⚠️ AJOUT (01/12/2026, pack v21 `app-assets/forge-armory-app-assets`) - PASTILLE D'ÉTAT du bloc Connexion
// (non connecté / connecté / session expirée). Les styles sont dans `BlocConnexion.css` (copie TELLE QUELLE du
// `composants/BlocConnexion.css` du pack, hors catalogue). Les LOSANGES sont insérés À LA MAIN (SVG inline 14×26),
// couleurs décrites en commentaire à la fin du fichier CSS : non connecté = contour #9aa3b0 sans remplissage
// (stroke 1.6) ; connecté = remplissage dégradé #8ff3ff→#1cc6ff + drop-shadow(0 0 5px #3fdcff) ; expiré = contour
// + moitié basse remplie #e8a55c.
// EN: ADDED - connection status pill; the diamond is drawn inline per state, colors per the CSS file's trailing comment.
import "./BlocConnexion.css";

export type EtatConnexion = "repos" | "on" | "exp";

const LIBELLES: Record<EtatConnexion, string> = { repos: "Non connecté", on: "Connecté", exp: "Session expirée" };

const LOSANGE = "M7 1 L13 13 L7 25 L1 13 Z";   // 14 × 26, pointe en haut

function Losange({ etat }: { etat: EtatConnexion }) {
  if (etat === "on")
    return (
      <svg width="14" height="26" viewBox="0 0 14 26" aria-hidden="true">
        <defs>
          <linearGradient id="fa-pastille-losange-on" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8ff3ff" />
            <stop offset="1" stopColor="#1cc6ff" />
          </linearGradient>
        </defs>
        <path d={LOSANGE} fill="url(#fa-pastille-losange-on)" style={{ filter: "drop-shadow(0 0 5px #3fdcff)" }} />
      </svg>
    );
  if (etat === "exp")
    return (
      <svg width="14" height="26" viewBox="0 0 14 26" aria-hidden="true">
        <path d={LOSANGE} fill="none" stroke="#e8a55c" strokeWidth="1.6" />
        <path d="M1 13 L7 25 L13 13 Z" fill="#e8a55c" />
      </svg>
    );
  return (
    <svg width="14" height="26" viewBox="0 0 14 26" aria-hidden="true">
      <path d={LOSANGE} fill="none" stroke="#9aa3b0" strokeWidth="1.6" />
    </svg>
  );
}

export default function PastilleConnexion({ etat }: { etat: EtatConnexion }) {
  const libelle = LIBELLES[etat];
  return (
    <span
      className={`pastille${etat === "on" ? " on" : etat === "exp" ? " exp" : ""}`}
      role="status"
      aria-label={`Statut : ${libelle}`}
      data-etat-connexion={etat}
    >
      <span className="pastille__in">
        <Losange etat={etat} />
        <span>{libelle}</span>
      </span>
    </span>
  );
}
