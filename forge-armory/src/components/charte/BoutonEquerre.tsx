// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.2) - bouton écrit à équerres (4 coins), classe `fa-eq` de `src/styles/charte.css`. Variante `enjeu` = action qui écrit dans le jeu (dorée, avec losange). / EN: corner-bracket button, `fa-eq` class from charte.css. `enjeu` variant = in-game action (gold, with diamond).
import type { ButtonHTMLAttributes, ReactElement, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: "standard" | "enjeu";
  /** FR : ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 2ᵉ vague) - taille « compacte » pour les rangées denses (résultats de recherche, cartes d'inventaire, rangées de filtres) : classe `fa-eq--compacte` de charte.css. / EN: "compact" size for dense rows (search results, inventory cards, filter rows): `fa-eq--compacte` class from charte.css. */
  taille?: "standard" | "compacte";
  /** FR : raison écrite à côté quand le bouton est désactivé (vue modèle de l'Optimiseur). */
  raisonDesactive?: string;
  children: ReactNode;
};

export default function BoutonEquerre({ variante = "standard", taille = "standard", raisonDesactive, className, children, type = "button", ...reste }: Props): ReactElement {
  const bouton = (
    <button
      type={type}
      className={["fa-eq", variante === "enjeu" ? "fa-eq--enjeu" : "", taille === "compacte" ? "fa-eq--compacte" : "", className].filter(Boolean).join(" ")}
      {...reste}
    >
      {variante === "enjeu" && (
        <svg className="fa-eq__losange" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0.8 L11.2 6 L6 11.2 L0.8 6 Z" fill="#e8b53a" /></svg>
      )}
      {children}
    </button>
  );
  if (reste.disabled && raisonDesactive) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center" }}>
        {bouton}
        <span className="fa-raison">{raisonDesactive}</span>
      </span>
    );
  }
  return bouton;
}
