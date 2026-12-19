// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.6) - page de test de la confirmation maison (`ConfirmationProvider` + `useConfirmation`) : deux boutons ouvrent la fenêtre de confirmation, l'un en variante standard, l'autre en variante « enjeu ». Le résultat (true/false) est exposé sur `window.__derniere`. / EN: test page for the in-app confirmation dialog.
import { createRoot } from "react-dom/client";
import { ConfirmationProvider, useConfirmation } from "../../src/components/charte/Confirmation";

function Contenu() {
  const confirmer = useConfirmation();
  const demander = (variante?: "enjeu") =>
    confirmer({
      titre: "Supprimer « Test 1 »",
      message: "Le load-out « Test 1 » sera supprimé de ce navigateur.",
      libelleConfirmer: "Supprimer",
      variante,
    }).then((ok) => { (window as unknown as { __derniere: boolean }).__derniere = ok; });
  return (
    <div style={{ padding: "1rem", display: "flex", gap: "0.5rem" }}>
      <button data-ouvrir-standard="" onClick={() => demander()}>Ouvrir standard</button>
      <button data-ouvrir-enjeu="" onClick={() => demander("enjeu")}>Ouvrir en jeu</button>
    </div>
  );
}

createRoot(document.getElementById("racine")!).render(
  <ConfirmationProvider>
    <Contenu />
  </ConfirmationProvider>
);
(window as unknown as { __pret: boolean }).__pret = true;
