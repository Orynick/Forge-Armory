import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../src/styles/charte.css";
import SelecteurInventaire from "../../src/components/SelecteurInventaire";
import InfobulleGlobale from "../../src/components/InfobulleGlobale";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { InventairePartageContext, type InventairePartage } from "../../src/lib/inventairePartage";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers } from "../logique/fixtures/fauxManifest";
import { creerInventaireVolumineux } from "./faux/inventaireVolumineux";
import type { GearPiece } from "../../src/types/build";

const { db } = creerFausseDb(ajouterArmeRevisionAPaliers(manifestArmesDeTest()));
const pieces = creerInventaireVolumineux(300);
const membership = { membershipId: "1", membershipType: 3, displayName: "Test#1234" };
const partage: InventairePartage = {
  etat: "pret",
  objets: pieces,
  chargeA: new Date(0),
  erreur: null,
  charger: async () => {},
  marquerPerime: () => {},
};

function InventaireTest() {
  return (
    <InventairePartageContext.Provider value={partage}>
      <BlocsRepliablesProvider>
        <div className="app-shell" data-test-infobulle-poids="">
          <SelecteurInventaire membership={membership} db={db as never} onAjouterObjet={(_piece: GearPiece) => {}} />
        </div>
      </BlocsRepliablesProvider>
      <InfobulleGlobale />
    </InventairePartageContext.Provider>
  );
}

createRoot(document.getElementById("racine")!).render(<InventaireTest />);

(window as unknown as { __mesurerMontage: () => unknown }).__mesurerMontage = () => {
  const hote = document.createElement("div");
  document.body.appendChild(hote);
  const root = createRoot(hote);
  const debut = performance.now();
  flushSync(() => root.render(<InventaireTest />));
  const duree = performance.now() - debut;
  const corps = hote.querySelector("#bloc-corps-inventaire") ?? hote;
  const resultat = {
    duree,
    armes: pieces.length,
    elements: corps.querySelectorAll("*").length,
    enveloppes: corps.querySelectorAll(".fa-infobulle-declencheur").length,
    boutonsI: corps.querySelectorAll("[data-infobulle-i]").length,
    declencheurs: corps.querySelectorAll("[data-infobulle-declencheur]").length,
  };
  flushSync(() => root.unmount());
  hote.remove();
  return resultat;
};
(window as unknown as { __pret: boolean }).__pret = true;
