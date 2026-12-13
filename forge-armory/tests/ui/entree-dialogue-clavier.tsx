// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A8) - page de test du hook clavier des fenêtres (`useDialogueClavier`) : une Modale qui ouvre une SECONDE Modale, pour vérifier la pile de dialogues (Échap ne ferme que celle du dessus), la boucle Tab/Shift+Tab et le retour du focus. / EN: test page for the keyboard dialog hook: a Modal opening a second Modal.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import Modale from "../../src/components/Modale";
import FenetreChangelog from "../../src/components/FenetreChangelog";

function Hote() {
  const [premiere, setPremiere] = useState(false);
  const [seconde, setSeconde] = useState(false);
  // ⚠️ AJOUT (12/12/2026, revue #83) : section Changelog pour contrôler Échap + retour du focus sur la fenêtre réelle. / EN: changelog section to control Escape + focus return on the real window.
  const [changelog, setChangelog] = useState(false);
  return (
    <div style={{ padding: 16, fontFamily: "system-ui, sans-serif" }}>
      <button type="button" data-ouvrir-premiere="" onClick={() => setPremiere(true)}>Ouvrir la première</button>{" "}
      <button type="button" data-ouvrir-changelog="" onClick={() => setChangelog(true)}>Changelog</button>
      {changelog && <FenetreChangelog onFermer={() => setChangelog(false)} />}
      {premiere && (
        <Modale titre="Première fenêtre" onFermer={() => setPremiere(false)}>
          <button type="button" data-ouvrir-seconde="" onClick={() => setSeconde(true)}>Ouvrir la seconde</button>{" "}
          <button type="button" data-fermer-premiere="" onClick={() => setPremiere(false)}>Fermer la première</button>
        </Modale>
      )}
      {seconde && (
        <Modale titre="Seconde fenêtre" onFermer={() => setSeconde(false)}>
          <button type="button" data-fermer-seconde="" onClick={() => setSeconde(false)}>Fermer la seconde</button>
        </Modale>
      )}
    </div>
  );
}

const w = window as unknown as { __pret: boolean };
createRoot(document.getElementById("racine")!).render(<Hote />);
w.__pret = true;
