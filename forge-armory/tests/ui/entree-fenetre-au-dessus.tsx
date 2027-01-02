import { useState } from "react";
import { createRoot } from "react-dom/client";
import "../../src/styles/charte.css";
import ExplorateurCompact from "../../src/components/ExplorateurCompact";   // ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-1) : SelecteurInventaire remplacé par le vrai « Trouver un objet ».
import { BlocRepliable, BlocsRepliablesProvider, useBlocRepliable } from "../../src/components/BlocRepliable";
import Modale from "../../src/components/Modale";
import RappelDoctrine from "../../src/components/RappelDoctrine";
import type { GearPiece, SubclassConfig } from "../../src/types/build";
import InfobulleGlobale from "../../src/components/InfobulleGlobale";
import { InventairePartageContext, type InventairePartage } from "../../src/lib/inventairePartage";
import { installerFauxBungie } from "./faux/bungie";
import { creerCasqueChatoyant } from "../logique/fixtures/casqueChatoyant";
import { creerFausseDb } from "../logique/fixtures/fauxManifest";

const casque = creerCasqueChatoyant();
const objets = casque.objets as Record<number, unknown>;
objets[9501] = { displayProperties: { name: "Perk listé A", icon: "/icons/x.png", description: "Effet du perk listé A." }, plug: { plugCategoryIdentifier: "plugs.armor_perk" } };
objets[9502] = { displayProperties: { name: "Perk listé B", icon: "/icons/x.png", description: "Effet du perk listé B." }, plug: { plugCategoryIdentifier: "plugs.armor_perk" } };
casque.c1.perksParColonne = [...(casque.c1.perksParColonne ?? []), { socketIndex: 7, hash: 9501 }];
casque.c1.plugsDisponiblesParColonne = { ...(casque.c1.plugsDisponiblesParColonne ?? {}), 7: [9502] };
const fausseDb = creerFausseDb(casque.defs).db as never;
installerFauxBungie();
// ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-1) : l'inventaire partagé contient le casque chatoyant (comme entree-infobulle-poids), état « pret ».
const membership = { membershipId: "1", membershipType: 3, displayName: "Test#1234" };
const partage: InventairePartage = {
  etat: "pret",
  objets: [casque.c1 as GearPiece],
  chargeA: new Date(0),
  erreur: null,
  charger: async () => {},
  marquerPerime: () => {},
};

function BlocManifest() {
  return (
    <BlocRepliable id="manifest" {...useBlocRepliable("manifest")}>
      <div style={{ height: 420 }}>Contenu du bloc Recherche dans le Manifest</div>
    </BlocRepliable>
  );
}

function BlocModale() {
  const [ouverte, setOuverte] = useState(false);
  return (
    <BlocRepliable id="sauvegarde" {...useBlocRepliable("sauvegarde")}>
      <button type="button" data-ouvrir-modale="" onClick={() => setOuverte(true)}>Ouvrir la modale depuis le bloc</button>
      {ouverte && (
        <Modale titre="Modale depuis un bloc" onFermer={() => setOuverte(false)} fermerSurFond>
          <p>Contenu de la modale ouverte depuis un bloc.</p>
          <button type="button" data-dans-modale="">Action sans fermeture</button>
          <button type="button" data-derniere-modale="">Dernier focusable</button>
        </Modale>
      )}
    </BlocRepliable>
  );
}

function BlocRappel() {
  const [ouvert, setOuvert] = useState(false);
  const subclass = { element: "solaire" } as SubclassConfig;
  return (
    <BlocRepliable id="mon-build" {...useBlocRepliable("mon-build")}>
      <button type="button" data-ouvrir-rappel="" onClick={() => setOuvert(true)}>Ouvrir le rappel Doctrine</button>
      {ouvert && <RappelDoctrine nomContexte="Build test" subclass={subclass} db={null} onFermer={() => setOuvert(false)} />}
    </BlocRepliable>
  );
}

function BlocTrouverObjet() {
  // ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-1) : le bloc « Trouver un objet », comme dans DashboardPage.
  return (
    <BlocRepliable id="trouver-objet" {...useBlocRepliable("trouver-objet")}>
      <ExplorateurCompact db={fausseDb} membership={membership} />
    </BlocRepliable>
  );
}

function Hote() {
  return (
    <InventairePartageContext.Provider value={partage}>
      <div className="app-shell">
        <BlocManifest />
        <BlocTrouverObjet />
        <BlocModale />
        <BlocRappel />
      </div>
    </InventairePartageContext.Provider>
  );
}

createRoot(document.getElementById("racine")!).render(<BlocsRepliablesProvider><Hote /><InfobulleGlobale /></BlocsRepliablesProvider>);
(window as unknown as { __pret: boolean }).__pret = true;
