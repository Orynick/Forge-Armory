// FR : ⚠️ AJOUT (19/12/2026, ergonomie lot C1, sous-lot C1-1) - page de test du test d'interface `tests/ui/infobulle-perk.py` (infobulle de perk, spec C1 §2.1/§2.2 endroits 1 et 2, §2.3). Monte la VRAIE `PageForge` sur le faux Manifest (arme « Fusil à paliers » 5010 avec ses perks améliorés) : la fenêtre Détails (onglet Inventaire, puces SÉLECTIONNABLES + aperçu de stats) et la fenêtre de la Collection (puces simples) y ouvrent l'infobulle de perk.
// Variantes par l'adresse : `?clarity` → une FAUSSE base Clarity (format réel) est servie par le `fetch` factice puis chargée par `demarrerClarity()` (seul `main.tsx` l'appelle d'habitude : aucune page de test ne charge la base, et `idb` y est factice — sans cet appel le critère 8 « avec une fausse base Clarity » serait intrestable).
// Paires de perks LOCALES à cette page (les fixtures partagées ne changent pas) : Canon Z (descriptions IDENTIQUES base/améliorée → « Même texte… » avec Clarity), Canon V (identiques, SANS Clarity → « Même texte… » seul), Canon W (plusieurs phrases → « Version améliorée » ne montre que ce qui change ; `investmentStats` Portée +10 → aperçu de stats dans Détails).
// EN: ⚠️ ADDED - test page for `tests/ui/infobulle-perk.py`. Mounts the REAL `PageForge` on the fake Manifest; `?clarity` serves a fake Clarity base (real format) through a fake `fetch` then loads it via `demarrerClarity()`. Perk pairs are local to this page.
import { createRoot } from "react-dom/client";
import "../../src/styles/charte.css";   // la charte (équerres `fa-encart` de la bulle, var(--fa-texte-2)) — build.mjs l'embarque dans le HTML
import PageForge from "../../src/components/PageForge";
import InfobulleGlobale from "../../src/components/InfobulleGlobale";
import { demarrerClarity } from "../../src/lib/clarity/clarity";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers, T_OBJET, T_PLUGSET } from "../logique/fixtures/fauxManifest";

const params = new URLSearchParams(location.search);
const defs = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defs);
const objets = defs[T_OBJET] as Record<number, Record<string, unknown>>;
const jeux = defs[T_PLUGSET] as Record<number, { reusablePlugItems: Array<{ plugItemHash: number }> }>;

const plugLocal = (nom: string, type: string, plugCat: string, description: string, stats?: Array<[number, number]>) => ({
  displayProperties: { name: nom, icon: "/icons/x.png", description },
  itemTypeDisplayName: type,
  plug: { plugCategoryIdentifier: plugCat },
  ...(stats ? { investmentStats: stats.map(([statTypeHash, value]) => ({ statTypeHash, value })) } : {}),
});
// Canon Z (6905/6906) : descriptions IDENTIQUES → la bulle affiche « Même texte que la version de base dans le jeu ; les chiffres sont dans Clarity ci-dessous. » (6905 est dans la fausse base Clarity).
objets[6905] = plugLocal("Canon Z", "Canon", "barrels", "Effet identique.");
objets[6906] = plugLocal("Canon Z", "Canon amélioré", "barrels", "Effet identique.");
// Canon V (6909/6910) : descriptions IDENTIQUES et ABSENT de Clarity → « Même texte que la version de base dans le jeu. » (sans la proposition Clarity).
objets[6909] = plugLocal("Canon V", "Canon", "barrels", "Effet muet.");
objets[6910] = plugLocal("Canon V", "Canon amélioré", "barrels", "Effet muet.");
// Canon W (6907/6908) : plusieurs phrases → seule « Troisième phrase ajoutée. » change ; Portée +10 → aperçu « Si choisi : Portée +10 » dans la fenêtre Détails.
objets[6907] = plugLocal("Canon W", "Canon", "barrels", "Première phrase. Seconde phrase.", [[1234, 10]]);
objets[6908] = plugLocal("Canon W", "Canon amélioré", "barrels", "Première phrase. Seconde phrase. Troisième phrase ajoutée.", [[1234, 10]]);
jeux[8101].reusablePlugItems.push({ plugItemHash: 6905 }, { plugItemHash: 6906 }, { plugItemHash: 6907 }, { plugItemHash: 6908 }, { plugItemHash: 6909 }, { plugItemHash: 6910 });
defs["DestinyStatDefinition"] = { ...(defs["DestinyStatDefinition"] ?? {}), 1234: { displayProperties: { name: "Portée" } } };

const { db } = creerFausseDb(defs);

// FR : une arme POSSÉDÉE (« Fusil à paliers », w1) dont le roll réel équipe Canon X (6901) en colonne 1 : les autres canons y sont sélectionnables et leur aperçu de stats se calcule. / EN: an OWNED weapon whose real roll equips Canon X.
(window as unknown as { __piecesForge: unknown[] }).__piecesForge = [
  { stats: {}, isExotic: false, rarete: "Légendaire", icone: "", itemHash: 5010, itemInstanceId: "w1", nom: "Fusil à paliers", slot: "energie", typeArme: "Fusil à impulsion", origine: "titan", equipe: true,
    perkHashes: [6901, 6912, 6921, 6931], perksParColonne: [{ socketIndex: 1, hash: 6901 }, { socketIndex: 2, hash: 6912 }, { socketIndex: 3, hash: 6921 }, { socketIndex: 4, hash: 6931 }] },
];

// FR : fausse base Clarity au format RÉEL (blocs `linesContent`, marqueurs `pve`, `spacer`, lien) : 6901 (Canon X) et sa version améliorée 6902 sont connues, 6905 (Canon Z) aussi ; 6903 (Canon Y), 6907 (Canon W) et 6909 (Canon V) n'y sont PAS. / EN: fake Clarity base in the REAL format.
const BASE_CLARITY = [
  { hash: 6901, name: "Canon X", type: "Weapon Trait", descriptions: { en: [
    { linesContent: [{ text: "Grants 10 Range. " }, { text: "PvE: 10.", classNames: ["pve"] }] },
    { classNames: ["spacer"] },
    { linesContent: [{ text: "Research: " }, { text: "d2clarity.com", classNames: ["link"], link: "https://d2clarity.com" }] },
  ] } },
  { hash: 6902, name: "Canon X", type: "Weapon Trait Enhanced", descriptions: { en: [
    { linesContent: [{ text: "Enhanced: grants 15 Range." }] },
  ] } },
  { hash: 6905, name: "Canon Z", type: "Weapon Trait", descriptions: { en: [
    { linesContent: [{ text: "Identical effect, tested numbers." }] },
  ] } },
];

(window as unknown as { fetch: unknown }).fetch = async (url: string) => {
  const reponse = (corps: unknown, status = 200) => ({ ok: status === 200, status, json: async () => corps, text: async () => JSON.stringify(corps) });
  const u = String(url);
  if (u.includes("versions.json")) return reponse({ descriptions: 999 });
  if (u.includes("clarity.json")) return reponse(BASE_CLARITY);
  if (!u.includes("components=800")) return reponse({ ErrorCode: 1, Response: {} });
  return reponse({ ErrorCode: 1, Response: { profileCollectibles: { data: { collectibles: { "9010": { state: 0 } } } }, characterCollectibles: { data: {} } } });
};

const membership = { membershipId: "1", membershipType: 3, displayName: "Test#1234" };
createRoot(document.getElementById("racine")!).render(
  <div className="app-shell">
    <PageForge db={db} membership={membership} />
    <InfobulleGlobale />
  </div>
);
(window as unknown as { __pret: boolean }).__pret = true;
// FR : `?clarity` : charge la fausse base en mémoire (les composants abonnés — ligne de crédit, bulle — se re-rendent). / EN: `?clarity`: loads the fake base in memory (subscribed components re-render).
if (params.has("clarity")) void demarrerClarity();
