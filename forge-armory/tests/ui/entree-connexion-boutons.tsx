// FR : ⚠️ CHANGÉ (15/12/2026, ergonomie lot B, B4) - page de test du bloc Connexion : le bloc est REMPLACÉ par la barre « Prêt » (B4.3). La page monte maintenant le VRAI `BarrePret` (branche non connectée par défaut, connectée sans `?deconnecte=1`). Modes conservés pour les composants seuls (B5 réutilise BoutonsViewsCompte) : `?vues-compte` monte `BoutonsViewsCompte` seul (mesures de pixels de connexion-boutons.py) ; `?rappel` monte `RappelAppliPC` avec props explicites (tests de rappel-appli-pc.py : `?rappel&bureau&pasweb&lien=...`). `window.__clics` enregistre les clics. / EN: the Connection block is replaced by the "Ready" bar (B4.3); the page now mounts the real BarrePret. Kept modes for standalone components.
import "../../src/styles/charte.css";   // ⚠️ AJOUT (15/12/2026, lot B, B4.4) : la page charge la charte. / EN: the page loads the charter.
import { createRoot } from "react-dom/client";
import BarrePret from "../../src/components/BarrePret";
import { InventairePartageContext, type InventairePartage } from "../../src/lib/inventairePartage";
import BoutonsViewsCompte from "../../src/components/BoutonsVuesCompte";
import RappelAppliPC from "../../src/components/RappelAppliPC";
import type { EtatManifest } from "../../src/components/MessagePrerequis";

// FR : le rappel PC n'est visible que dans un build WEB : global posé avant le rendu. / EN: PC reminder only shows in a WEB build: global set before render.
(window as unknown as Record<string, unknown>).__WEB__ = true;

const sp = new URLSearchParams(location.search);
const connecte = !sp.has("deconnecte");
(window as unknown as { __clics: string[] }).__clics = [];
const clic = (nom: string) => () => (window as unknown as { __clics: string[] }).__clics.push(nom);

const partageFixe: InventairePartage = {
  etat: "pret",
  objets: [],
  chargeA: new Date(2026, 11, 15, 14, 5),
  erreur: null,
  charger: async () => {},
  marquerPerime: () => {},
};
const manifestPret: EtatManifest = { etat: "pret", etape: null, erreur: null };

function App() {
  if (/vues-compte/.test(location.search)) {
    // FR : mode composant seul (inchangé depuis 21/10/2026 ; B5 réutilise BoutonVue). / EN: standalone component mode.
    return (
      <div className="app-shell">
        <div className="connexion-vues-compte" style={{ display: "flex", flexDirection: "column", gap: "0.5rem", alignItems: "flex-start" }}>
          <BoutonsViewsCompte onCarriere={clic("carriere")} onAccomplissements={clic("accomplissements")} />
        </div>
      </div>
    );
  }
  if (/rappel/.test(location.search)) {
    // FR : props explicites car le test pilote web/bureau/lien par l'URL. / EN: explicit props driven by the URL.
    return (
      <div className="app-shell">
        <RappelAppliPC web={!sp.has("pasweb")} bureau={sp.has("bureau")} lien={sp.has("lien") ? (sp.get("lien") ?? "") : "https://exemple.org/forge-armory-setup.exe"} />
      </div>
    );
  }
  return (
    <div className="app-shell">
      <InventairePartageContext.Provider value={partageFixe}>
        <BarrePret
          connecte={connecte}
          nomBungie="Test#1234"
          enCours={false}
          erreurTest={null}
          etatManifest={manifestPret}
          etapesPassees={[]}
          onLancerConnexion={clic("connexion")}
          onDemanderChargement={clic("charger-donnees")}
          onDemanderAnnulation={clic("annuler-chargement")}
          onActualiser={clic("actualiser")}
          simulationActive={false}
          nbSimulations={0}
          onVoirSimulations={clic("voir-simulations")}
        />
      </InventairePartageContext.Provider>
    </div>
  );
}
createRoot(document.getElementById("racine")!).render(<App />);
(window as unknown as { __pret: boolean }).__pret = true;
