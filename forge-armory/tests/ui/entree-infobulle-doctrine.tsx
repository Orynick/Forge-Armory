// FR : ⚠️ AJOUT (20/12/2026, ergonomie lot C1, sous-lot C1-3b) - page de test du test d'interface `tests/ui/infobulle-perk.py` (partie J, endpoint 12 de la spec C1 §2.2 : infobulle de perk sur les cartes d'options de la Doctrine). Monte le VRAI `GrilleDoctrine` avec un profil Bungie FACTICE (fetch intercepté : un Titan avec une sous-classe solaire équipée, l'aspect 7701 socketé en jeu → mention « 🎮 Équipé en jeu en ce moment ») et des defs Manifest crafted (sous-classe 7700, catégorie de socket « Aspects » 8800, deux aspects 7701/7702 avec descriptions). Aucune page existante n'affiche de cartes d'options (repli.html charge « 0 sous-classe ») — Analyze C1-3 constat 3. L'auth est le faux module oauth de build.mjs (jeton de test). / EN: ⚠️ ADDED - test page for the Doctrine option-card tooltip (spec C1 §2.2 place 12): mounts the REAL GrilleDoctrine with a FAKE Bungie profile (intercepted fetch: a Titan with an equipped solar subclass, aspect 7701 socketed in game → "🎮 Equipped in game right now" mention) and crafted Manifest defs. No existing page shows option cards. Auth is build.mjs's fake oauth module.
import { createRoot } from "react-dom/client";
import { useState } from "react";
import "../../src/styles/charte.css";   // la charte (cartes à équerres fa-encart fa-carte) — build.mjs l'embarque dans le HTML
import GrilleDoctrine from "../../src/components/GrilleDoctrine";
import InfobulleGlobale from "../../src/components/InfobulleGlobale";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { creerFausseDb, manifestArmesDeTest, T_OBJET } from "../logique/fixtures/fauxManifest";
import { BUCKET_HASH_SOUS_CLASSE } from "../../src/data/constantesManifest";
import type { SubclassConfig } from "../../src/types/build";

const defs = manifestArmesDeTest();
const objets = defs[T_OBJET] as Record<number, Record<string, unknown>>;
// Sous-classe solaire d'essai 7700 : bucket Subclass (lue par listerSousClassesPossedees), élément détecté via plugCategoryIdentifier « subclass.solaire » (devinerElement, piste 1), une catégorie de socket « Aspects » avec deux options.
defs["DestinySocketCategoryDefinition"] = { ...((defs["DestinySocketCategoryDefinition"] as Record<number, unknown>) ?? {}), 8800: { displayProperties: { name: "Aspects" } } };
objets[7700] = {
  displayProperties: { name: "Doctrine d'essai", icon: "/icons/doctrine.png" },
  inventory: { bucketTypeHash: BUCKET_HASH_SOUS_CLASSE },
  plugCategoryIdentifier: "subclass.solaire",
  sockets: {
    socketCategories: [{ socketCategoryHash: 8800, socketIndexes: [0] }],
    socketEntries: [{ reusablePlugItems: [{ plugItemHash: 7701 }, { plugItemHash: 7702 }] }],
  },
};
objets[7701] = { displayProperties: { name: "Aspect solaire A", icon: "/icons/aspect-a.png", description: "Effet de l'aspect solaire A." }, itemTypeDisplayName: "Aspect" };
objets[7702] = { displayProperties: { name: "Aspect solaire B", icon: "/icons/aspect-b.png", description: "Effet de l'aspect solaire B." }, itemTypeDisplayName: "Aspect" };
const { db } = creerFausseDb(defs);

// FR : profil Bungie factice — un Titan (classType 0) avec la sous-classe 7700 ÉQUIPÉE (instance sc1) dont l'aspect 7701 est socketé en jeu (isEnabled) → hashesEquipes = [7701] → carte 7701 avec equipeEnJeu. / EN: fake Bungie profile.
(window as unknown as { fetch: unknown }).fetch = async (url: string) => {
  const reponse = (corps: unknown, status = 200) => ({ ok: status === 200, status, json: async () => corps, text: async () => JSON.stringify(corps) });
  if (String(url).includes("/Profile/")) {
    return reponse({ ErrorCode: 1, Response: {
      characters: { data: { char1: { classType: 0 } } },
      characterInventories: { data: {} },
      characterEquipment: { data: { char1: { items: [{ itemHash: 7700, itemInstanceId: "sc1" }] } } },
      itemComponents: { sockets: { data: { sc1: { sockets: [{ plugHash: 7701, isEnabled: true }] } } } },
    } });
  }
  return reponse({ ErrorCode: 1, Response: {} });
};

const SUBCLASS_INITIALE: SubclassConfig = { classe: "titan", element: "solaire", subclassItemHash: 7700, superHash: 0, aspectHashes: [], fragmentHashes: [], meleeHash: 0, grenadeHash: 0, classeHash: 0, sautHash: 0 };

function Hote() {
  const [subclass, setSubclass] = useState<SubclassConfig>(SUBCLASS_INITIALE);
  return (
    <div className="app-shell" style={{ maxWidth: 760, margin: "1rem auto", padding: "0 1rem" }}>
      <GrilleDoctrine
        membership={{ membershipId: "1", membershipType: 3, displayName: "Test#1234" }}
        db={db}
        classeActuelle="titan"
        subclass={subclass}
        onChangerSubclass={(maj) => setSubclass((s) => ({ ...s, ...maj }))}
        onChangerClasse={(classe) => setSubclass((s) => ({ ...s, classe }))}
      />
    </div>
  );
}
createRoot(document.getElementById("racine")!).render(<ConfirmationProvider><BlocsRepliablesProvider><Hote /><InfobulleGlobale /></BlocsRepliablesProvider></ConfirmationProvider>);
(window as unknown as { __pret: boolean }).__pret = true;
