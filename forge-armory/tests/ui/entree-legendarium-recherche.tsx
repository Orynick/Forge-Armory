// FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B10.4) - page d'entrée du test d'interface
// `legendarium-recherche` : le vrai composant Bibliotheque avec une fausse base contenant 4 pages
// de Lore (section « Légendes D2 », livre repli « Tomes de Légendes ») : « Le Dévoreur », « La
// Frontière » (texte avec « voyageur »), « Le Voyageur » (texte « voyageur … ombre »), « L'Ombre du
// voyageur ». Recherche « zéphyr » → 3 résultats. Aucun appel réseau réel.
// EN: entry page of the `legendarium-recherche` UI test: the real Bibliotheque with a fake db of
// 4 lore pages; "voyageur" → 3 results. No real network call.
import { createRoot } from "react-dom/client";
import "../../src/styles/charte.css";   // ⚠️ AJOUT (16/12/2026, lot B, B10.4) : la page charge la charte (build.mjs l'embarque alors dans le HTML). / EN: the page loads the charter (inlined by build.mjs).
import Bibliotheque from "../../src/components/Bibliotheque";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { creerFausseDb } from "../logique/fixtures/fauxManifest";

const w = window as unknown as { __pret: boolean };
const T_LORE = "DestinyLoreDefinition";
const lore = (titre: string, corps: string) => ({ displayProperties: { name: titre, description: corps } });
const { db } = creerFausseDb({
  [T_LORE]: {
    8001: lore("Le Dévoreur", "Le Dévoreur dévore les mondes."),
    8002: lore("La Frontière", "La lumière du zéphyr danse sur la frontière."),
    8003: lore("Le Zéphyr", "Le zéphyr erre; l'ombre du gardien passe."),
    8004: lore("L'Ombre du zéphyr", "L'Ombre observe le zéphyr."),
  },
});

createRoot(document.getElementById("racine")!).render(
  <div className="app-shell">
    <BlocsRepliablesProvider>
      <Bibliotheque db={db} />
    </BlocsRepliablesProvider>
  </div>
);
w.__pret = true;
