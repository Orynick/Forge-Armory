// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B4.4) - page de test de la BARRE « PRÊT » (src/components/BarrePret.tsx) : le VRAI composant, la VRAIE charte (charte.css embarquée par build.mjs quand l'entrée l'importe), un faux `InventairePartageContext` pilotable. Scénario initial via l'URL (`?etat=deconnecte|pret|absent|chargement|cache|erreur|simulations`, `&inv=attente|pret|perime`), puis pilotage par `window.__barre.maj({...})`. `window.__clics` enregistre les actions. `__WEB__=true` posé pour voir le rappel « Télécharger l'application » dans la barre (branche non connectée). Aucun appel réseau réel. Depuis la racine : node tests/ui/build.mjs barre-pret && python3 tests/ui/barre-pret.py
// EN: test page of the "Ready" bar: the REAL component, the REAL charter, a drivable fake InventairePartageContext. Initial scenario via URL, then driven by window.__barre.maj({...}).
import "../../src/styles/charte.css";   // ⚠️ AJOUT (15/12/2026, lot B, B4.4) : la page charge la charte (build.mjs l'embarque alors dans le HTML). / EN: the page loads the charter.
import { createRoot } from "react-dom/client";
import { useState } from "react";
import BarrePret from "../../src/components/BarrePret";
import { InventairePartageContext, type InventairePartage, type EtatInventaire } from "../../src/lib/inventairePartage";
import type { EtatManifest } from "../../src/components/MessagePrerequis";

// FR : le rappel PC n'est visible que dans un build WEB : on pose le global avant le rendu (lu à chaque rendu par estVersionWeb()). / EN: the PC reminder only shows in a WEB build: set the global before rendering.
(window as unknown as Record<string, unknown>).__WEB__ = true;

const sp = new URLSearchParams(location.search);
const etatInitial = sp.get("etat") ?? "pret";
const invInitial = (sp.get("inv") ?? "pret") as EtatInventaire;

const chargeAFixee = new Date(2026, 11, 15, 14, 5);   // 14:05 en local

function etatManifestInitial(): EtatManifest {
  switch (etatInitial) {
    case "absent": return { etat: "absent", etape: null, erreur: null };
    case "chargement": return { etat: "en-cours", etape: "Téléchargement des données du jeu (français)… · 12 / 34 Mo", erreur: null };
    case "cache": return { etat: "en-cours", etape: "Vérification des données du jeu…", erreur: null };
    case "erreur": return { etat: "erreur", etape: null, erreur: "Le téléchargement des données du jeu a échoué (500)." };
    default: return { etat: "pret", etape: null, erreur: null };
  }
}

function App() {
  const [connecte, setConnecte] = useState(etatInitial !== "deconnecte");
  const [etatManifest, setEtatManifest] = useState<EtatManifest>(etatManifestInitial());
  const [etapesPassees, setEtapesPassees] = useState<string[]>(etatInitial === "chargement" ? ["Vérification des données du jeu…"] : []);
  const [inv, setInv] = useState<EtatInventaire>(connecte ? invInitial : "attente");
  // ⚠️ AJOUT (18/12/2026, lot B, finitions b2) : erreur de l'inventaire pilotable (maj({ errInv: "Failed to fetch" }) → TypeError) — pour tester le bouton « Réessayer » de FA-RES-01 sur la ligne Inventaire. / EN: drivable inventory error.
  const [errInv, setErrInv] = useState<string | null>(null);
  const [simulations, setSimulations] = useState(etatInitial === "simulations" ? 2 : 0);
  // ⚠️ AJOUT (18/12/2026, lot B, finitions) : erreur de lecture du compte pilotable (paramètre `erreur` ou maj) — pour tester le bouton d'action « Réessayer » de FA-RES-01. / EN: drivable account-read error.
  const [erreurTest, setErreurTest] = useState<string | null>(sp.get("erreur"));
  const majErreur = (v: unknown) => setErreurTest(v as string | null);
  const clics = (window as unknown as { __clics: string[] }).__clics;
  const partage: InventairePartage = {
    etat: inv,
    objets: [],
    chargeA: inv === "pret" ? chargeAFixee : null,
    erreur: errInv ? new TypeError(errInv) : null,
    charger: async () => { clics.push("charger-inventaire"); },
    marquerPerime: () => { clics.push("marquer-perime"); },
  };
  (window as unknown as { __barre: { maj: (p: Record<string, unknown>) => void } }).__barre = {
    maj: (p) => {
      if ("connecte" in p) setConnecte(p.connecte as boolean);
      if ("etatManifest" in p) setEtatManifest(p.etatManifest as EtatManifest);
      if ("etapesPassees" in p) setEtapesPassees(p.etapesPassees as string[]);
      if ("inv" in p) setInv(p.inv as EtatInventaire);
      if ("errInv" in p) setErrInv(p.errInv as string | null);
      if ("simulations" in p) setSimulations(p.simulations as number);
      if ("erreurTest" in p) majErreur(p.erreurTest);
    },
  };
  return (
    <div className="app-shell">
      <InventairePartageContext.Provider value={partage}>
        <BarrePret
          connecte={connecte}
          nomBungie="Test#1234"
          enCours={false}
          erreurTest={erreurTest}
          etatManifest={etatManifest}
          etapesPassees={etapesPassees}
          onLancerConnexion={() => clics.push("connexion")}
          onDemanderChargement={() => clics.push("charger-donnees")}
          onDemanderAnnulation={() => clics.push("annuler-chargement")}
          onActualiser={() => { clics.push("actualiser"); }}
          simulationActive={simulations > 0}
          nbSimulations={simulations}
          onVoirSimulations={() => clics.push("voir-simulations")}
        />
      </InventairePartageContext.Provider>
    </div>
  );
}
(window as unknown as { __clics: string[] }).__clics = [];
createRoot(document.getElementById("racine")!).render(<App />);
(window as unknown as { __pret: boolean }).__pret = true;
