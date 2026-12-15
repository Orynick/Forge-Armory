// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B5.4) - page de test de l'ESPACE « COMPTE » (vrai PageCompte + vrai SelecteurViews 5 onglets + vraie BarrePret) :
// 5ᵉ onglet « Compte » allumé sur la vue compte ; rubrique par défaut Carrière ; rubrique Connexion : ligne compte (plateforme selon membershipType :
// 3 = « Steam », `?type-inconnu=1` = « plateforme inconnue »), « Déconnexion », « Télécharger l'application » (site seulement : `__WEB__=true` par défaut,
// `?hors-site=1` le retire) et l'interrupteur de diagnostic (visible en build dev `compte-dev`, absent sinon car le jeton factice n'est pas celui du propriétaire) ;
// « Déconnexion » remet la barre « Prêt » sur « Connexion à Bungie » ; `window.__changerVue("carriere"|"accomplissements")` teste les valeurs legacy (mènent à « compte »).
// `?deconnecte=1` : non connecté (barre « Connexion à Bungie » + message de prérequis dans l'espace Compte). Aucun appel réseau réel.
// Depuis la racine : node tests/ui/build.mjs compte && node tests/ui/build.mjs compte dev && python3 tests/ui/compte.py
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "../../src/styles/charte.css";   // ⚠️ AJOUT (15/12/2026, lot B, B5.4) : la page charge la charte (build.mjs l'embarque alors dans le HTML). / EN: the page loads the charter.
import SelecteurVues, { VueApp } from "../../src/components/SelecteurVues";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import PageCompte, { type RubriqueCompte } from "../../src/components/PageCompte";
import BarrePret from "../../src/components/BarrePret";
import { ETAT_PREREQUIS_PAR_DEFAUT } from "../../src/components/MessagePrerequis";

const params = new URLSearchParams(location.search);
const w = window as unknown as { __clics: string[]; __pret: boolean; __changerVue: (v: VueApp) => void; __WEB__?: boolean };
w.__clics = [];
// FR : `__WEB__ = true` par défaut (site) pour voir le rappel « Télécharger l'application » ; `?hors-site=1` simule l'appli installée. / EN: web by default; `?hors-site=1` = installed app.
w.__WEB__ = !params.has("hors-site");
const deconnecte = params.has("deconnecte");
const typeInconnu = params.has("type-inconnu");
const membership = { membershipId: "4611686018000000001", membershipType: typeInconnu ? 99 : 3, displayName: "Orygamer#4497" } as never;
const personnages = [{}, {}, {}] as never;   // 3 personnages lus

function App() {
  const [vue, setVue] = useState<VueApp>("analyseur");
  const [rubrique, setRubrique] = useState<RubriqueCompte>("carriere");
  const [connecte, setConnecte] = useState(!deconnecte);
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B5.2) : même mapping que DashboardPage.changerVue — les valeurs legacy mènent à « compte » (testé via window.__changerVue). / EN: same mapping as DashboardPage.
  const changerVue = (v: VueApp) => {
    if (v === "carriere") { w.__clics.push("carriere"); setRubrique("carriere"); setVue("compte"); }
    else if (v === "accomplissements") { w.__clics.push("accomplissements"); setRubrique("accomplissements"); setVue("compte"); }
    else { w.__clics.push(v); setVue(v); }
  };
  w.__changerVue = changerVue;
  return (
    <BlocsRepliablesProvider>
    <div className="app-shell">
      <BarrePret
        connecte={connecte}
        nomBungie={connecte ? "Orygamer#4497" : null}
        enCours={false}
        erreurTest={null}
        etatManifest={ETAT_PREREQUIS_PAR_DEFAUT.manifest}
        etapesPassees={[]}
        onLancerConnexion={() => { w.__clics.push("connexion"); }}
        onDemanderChargement={() => {}}
        onDemanderAnnulation={() => {}}
        onActualiser={() => {}}
        simulationActive={false}
        nbSimulations={0}
        onVoirSimulations={() => {}}
      />
      <SelecteurVues vue={vue === "carriere" || vue === "accomplissements" ? "compte" : vue} onChanger={changerVue} />
      {vue === "compte" && (
        <PageCompte
          rubrique={rubrique}
          onRubrique={(r) => { w.__clics.push(r); setRubrique(r); }}
          connecte={connecte}
          membership={connecte ? membership : null}
          nomBungie="Orygamer#4497"
          personnages={personnages}
          profilComplet={null}
          profilTriomphes={null}
          db={null}
          onDeconnexion={() => { w.__clics.push("deconnexion"); setConnecte(false); }}
        />
      )}
      {vue !== "compte" && <p style={{ color: "#7d7a70" }}>vue « {vue} » (hors périmètre de ce test)</p>}
    </div>
    </BlocsRepliablesProvider>
  );
}
createRoot(document.getElementById("racine")!).render(<App />);
w.__pret = true;
