// FR : ⚠️ AJOUT (06/12/2026, chantier draft-aide, SPEC-AIDE-2026-12-06) - menu « Aide » en pied de page : bouton discret à côté de « Crédits » ouvrant une modale (`Modale.tsx`, Échap ferme) listant UNE ENTRÉE PAR FONCTIONNALITÉ, repliable (`<details>` natif, clavier inclus) pour garder le menu compact. Contenu statique embarqué (`src/data/aide.ts`) : aucun appel réseau. / EN: footer "Help" menu: discreet button next to "Credits" opening a modal with one collapsible entry per feature. Static embedded content, no network call.

import { useState } from "react";
import Modale from "./Modale";
import { ENTREES_AIDE } from "../data/aide";

export default function MenuAide() {
  const [ouvert, setOuvert] = useState(false);

  return (
    <>
      <button
        type="button"
        data-ouvrir-aide=""
        onClick={() => setOuvert(true)}
        style={{ fontSize: "0.75rem", background: "none", border: "none", color: "#9a8f6a", cursor: "pointer", padding: 0, textDecoration: "underline" }}
      >
        Aide
      </button>
      {ouvert && (
        <Modale titre="Aide — à quoi sert chaque fonctionnalité ?" onFermer={() => setOuvert(false)} largeur={560} fermerSurFond>
          <ul data-menu-aide="" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            {ENTREES_AIDE.map((entree) => (
              <li key={entree.id} data-entree-aide={entree.id}>
                <details style={{ fontSize: "0.85rem" }}>
                  <summary style={{ cursor: "pointer", fontWeight: 600 }}>{entree.titre}</summary>
                  <p style={{ margin: "0.35rem 0 0.2rem", color: "#b7b3a8", lineHeight: 1.45 }}>{entree.texte}</p>
                </details>
              </li>
            ))}
          </ul>
        </Modale>
      )}
    </>
  );
}
