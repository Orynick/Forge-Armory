import "../../src/styles/charte.css";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : charte chargée (équerres + var(--fa-texte-2) dans les tests et captures). / EN: charter loaded.
import type { Database } from "sql.js";   // ⚠️ AJOUT (26/12/2026, C2-6b, relecture PR #154) : type de la base anglaise « en retard » (`?anglaisEnRetard`). / EN: type of the "late" English base.
// FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - page de test du VRAI composant `PageForge` (vue Collection des armes) avec un faux Manifest d'armes (`tests/logique/fixtures/fauxManifest.ts`) et une fausse API Bungie pour les collections. Variantes par l'adresse : `?modPrecoce` (une arme dont les mods précèdent des colonnes de perks), `?collections=erreur` (Bungie refuse), `?sansCompte` (non connecté), `?sansManifest` (Manifest non chargé), `?beaucoup` (130 armes en plus, pour la pagination).
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { useSimulations } from "../../src/lib/forge/storeSimulations";
import { appliquerSimulations, nbArmesSimulees } from "../../src/lib/forge/appliquerSimulation";
import { demoBuild } from "../../src/data/demoBuild";
import PageForge from "../../src/components/PageForge";
import InfobulleGlobale from "../../src/components/InfobulleGlobale";
import { InventairePartageContext, type InventairePartage } from "../../src/lib/inventairePartage";
import type { GearPiece } from "../../src/types/build";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeModPrecoce, ajouterArmeRevisionAPaliers, ajouterArmeAmelioree, ajouterArmeFaconnee, ajouterCatalogueArmures, ajouterSaisons, ajouterArmesReference, T_OBJET, T_PLUGSET } from "../logique/fixtures/fauxManifest";
import { CLE_STOCKAGE, type Souhait } from "../../src/lib/souhaits/stockage";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";   // ⚠️ AJOUT (26/12/2026, C2-5b) : comme App.tsx, pour que la confirmation « Retirer » d'un souhait soit testable. / EN: ⚠️ ADDED - as in App.tsx, so the wish-removal confirmation is testable.
import { useExplorationCollectionArmes } from "../../src/lib/forge/useExplorationCollectionArmes";   // ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c1) : sonde `?inactif`. / EN: ⚠️ ADDED - `?inactif` probe.
import { REGLAGES_ARMES_PAR_DEFAUT } from "../../src/lib/forge/explorateurArmes";   // ⚠️ AJOUT (28/12/2026, BUG-PERKS-FACONNEES-INVENTAIRE, C2-4 ter) : `?demande=<texte>` passe une demande « Voir dans la Forge » à PageForge. / EN: `?demande=` passes a "See in Forge" request to PageForge.
import type { DemandeRechercheForge } from "../../src/components/ExplorateurCompact";   // ⚠️ AJOUT (28/12/2026, C2-4 ter) : forme exacte de la demande. / EN: exact shape of the request.

const params = new URLSearchParams(location.search);
const defs = manifestArmesDeTest();
if (params.has("pool")) ajouterArmeFaconnee(defs);   // ⚠️ v0.4.11 : arme façonnée d'essai à liste directe d'un perk ET pool derrière (comme la Mesure corrective)
// FR : ⚠️ AJOUT (26/12/2026, C2-6b) - `?reference` : les SIX ARMES de référence (5101–5106, perks 6501 « Frénésie », 6502 « Main de maître », 6503 « Dévoration » ; 5103 = memeColonne), pour tester la recherche bilingue des perks. Scoping à `?reference` : les autres pages ne changent pas. / EN: ⚠️ ADDED - `?reference`: the six reference weapons (perks 6501/6502/6503), for bilingual perk search tests.
if (params.has("reference")) ajouterArmesReference(defs);
if (params.has("paliers") || params.has("inventaire")) ajouterArmeRevisionAPaliers(defs);
// FR : ⚠️ AJOUT (26/12/2026, C2-5b) - `?souhaits` : QUATRE SOUHAITS d'essai en localStorage (cinétique 5003 « Arc d'essai », énergie 5001 « Fusil d'essai » + 5010 « Fusil à paliers », lourde 5002 « Lance-roquettes d'essai »), pour la série forge-souhaits.py. Scoping à `?souhaits` : les autres pages et les instantanés ne changent pas. / EN: ⚠️ ADDED - `?souhaits`: four test wishes in localStorage, scoped to this page only.
if (params.has("souhaits")) {
  ajouterArmeRevisionAPaliers(defs);   // FR : arme 5010 « Fusil à paliers » (perks 6901 « Canon X »…). / EN: weapon 5010 « Fusil à paliers ».
  ajouterArmeFaconnee(defs);   // ⚠️ AJOUT (26/12/2026, C2-5b relecture PR #152) : arme 5020 « Mesure corrective d'essai » (perk 7211 « Rainurage polygonal » qu'aucun souhait d'essai ne porte) : sert au contrôle « l'index est complété quand la liste grandit ». / EN: weapon 5020, for the "index completed when the list grows" control.
  const souhaits: Souhait[] = [
    { id: "s1", hashArme: 5003, nomArme: "Arc d'essai", categorie: "cinetique", perksVisées: { 1: 6101 }, ajouteLe: "2026-12-26T00:00:00.000Z" },
    { id: "s2", hashArme: 5001, nomArme: "Fusil d'essai", categorie: "energie", perksVisées: { 2: 6201, 3: 6301 }, ajouteLe: "2026-12-26T00:00:01.000Z" },
    { id: "s3", hashArme: 5002, nomArme: "Lance-roquettes d'essai", categorie: "lourde", perksVisées: { 1: 6801 }, ajouteLe: "2026-12-26T00:00:02.000Z" },
    { id: "s4", hashArme: 5010, nomArme: "Fusil à paliers", categorie: "energie", perksVisées: { 1: 6901 }, ajouteLe: "2026-12-26T00:00:03.000Z" },
  ];
  // FR : ⚠️ AJOUT (26/12/2026, C2-6b) - avec `?reference` : 5e souhait s6 sur l'arme de référence 5103 (sa perk 6503 « Dévoration » = « Devour » en anglais), pour le contrôle « mot libre anglais d'une perk possible ». / EN: ⚠️ ADDED - with `?reference`: a 5th wish s6 on reference weapon 5103 (perk 6503 = "Devour" in English).
  if (params.has("reference")) souhaits.push({ id: "s6", hashArme: 5103, nomArme: "Fusil jumeau de référence", categorie: "cinetique", perksVisées: { 2: 6503 }, ajouteLe: "2026-12-26T00:00:04.000Z" });
  localStorage.setItem(CLE_STOCKAGE, JSON.stringify({ version: 1, souhaits }));
}
// FR : ⚠️ AJOUT (25/12/2026, C2-4 bis, BUG-INDEX-PERKS-PARTAGE) - `?inventaire` ajoute l'arme 5009 « Fusil à traits améliorés » (collectible 9009, perk « Trait 1a » qu'AUCUNE arme possédée ne porte) : elle sert au test du symptôme (la Collection doit la trouver même si l'Inventaire a construit l'index en premier). Scoping à `?inventaire` : les autres pages et les instantanés ne changent pas. / EN: ⚠️ ADDED - `?inventaire` also adds weapon 5009 for the bug symptom test.
if (params.has("inventaire")) ajouterArmeAmelioree(defs);
(defs as Record<string, Record<number, unknown>>)[T_OBJET][7777] = { displayProperties: { name: "Arme façonnée" }, itemTypeDisplayName: "Intrinsèque" };   // ⚠️ v0.4.10 : perk « Arme façonnée » d'un AUTRE hash (repli par le nom)   // ⚠️ v0.4.6 : `?inventaire` a besoin de l'arme 5010 (ses armes possédées y renvoient)   // ⚠️ AJOUT (13/10/2026, v0.4.4) : arme à perks améliorés (structure réelle)
if (params.has("modPrecoce")) ajouterArmeModPrecoce(defs);   // arme dont les mods sont AVANT des colonnes de perks
if (params.has("beaucoup")) {
  const modele = (defs[T_OBJET] as Record<number, Record<string, unknown>>)[5003];
  for (let i = 0; i < 130; i++) (defs[T_OBJET] as Record<number, unknown>)[7000 + i] = { ...modele, displayProperties: { name: `Arme numéro ${String(i).padStart(3, "0")}`, icon: "/icons/x.png", description: "" }, collectibleHash: 8000 + i };
}
if (params.has("armures") && params.has("energie")) {   // ⚠️ AJOUT (24/10/2026) : coûts d'énergie des mods d'essai pour le DIAGNOSTIC : santé 3, classe 1, armes 3, ajustements 0 ; « Emplacement de mod vide » (198000) n'en a pas (illisible)
  ajouterCatalogueArmures(defs);
  const o = (defs as Record<string, Record<number, { plug?: Record<string, unknown> }>>)[T_OBJET];
  for (const [h, c] of [[7411, 3], [7412, 1], [7413, 3], [7421, 0], [7422, 0]] as Array<[number, number]>) o[h].plug = { ...(o[h].plug ?? {}), energyCost: { energyCost: c, energyTypeHash: 1 } };
  if (params.has("doublons")) {   // ⚠️ AJOUT (24/10/2026, « Diag d'abord ») : « Mod de santé » en DEUX versions dans le même jeu de plugs : 7411 (coût 3, +10) et 7451 (coût 4, autre description, bonus +5), comme les 107 noms à deux coûts du vrai compte
    o[7451] = { ...structuredClone(o[7411]), displayProperties: { name: "Mod de santé", description: "Ancienne version." }, investmentStats: [{ statTypeHash: 8801, value: 5 }], plug: { ...(o[7411].plug ?? {}), energyCost: { energyCost: 4, energyTypeHash: 1 } } } as never;
    (defs as Record<string, Record<number, { reusablePlugItems: Array<{ plugItemHash: number }> }>>)[T_PLUGSET][8301].reusablePlugItems.push({ plugItemHash: 7451 });
  }
} else
if (params.has("armures")) ajouterCatalogueArmures(defs);   // ⚠️ v0.4.12 : armures d'essai (casque, plastron exotique, marque de classe) pour la Forge des armures
if (params.has("saisons") || params.has("saisonsvoisin")) ajouterSaisons(defs, [5001, 5010, 5020, 5301], { sansHash: params.has("saisonsvoisin"), remplissage: params.has("lent") ? 100 : 0 });   // ⚠️ v0.4.11 : filigrane et saison pour ces armes (Collection et Forge). ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) : `?saisonsvoisin` (objets sans seasonHash, nom déduit d'un voisin de même filigrane) et `?lent` (balayage ralenti) repris à l'identique de entree-inventaire.tsx.
// FR : ⚠️ AJOUT (26/10/2026, règle de l'ajustement donnée par l'utilisateur : le « + » est PROPRE à la pièce) - deux ajustements de plus pour le casque a1 (dont le « + » est Mêlée, lu sur son ajustement équipé 7421) : 7423 « mêlée vers classe » et 7424 « Ajustement équilibré » (SANS aucune valeur dans le Manifest : son effet vient de la règle du jeu). Ajoutés ICI et non dans les données partagées, pour ne pas changer les autres tests. / EN: ⚠️ ADDED - two more tuning plugs for helmet a1, local to this page.
if (params.has("armures")) {
  const o = (defs as Record<string, Record<number, unknown>>)[T_OBJET];
  const plugAjust = (nom: string, inv: Array<[number, number]>) => ({ displayProperties: { name: nom, icon: "/icons/x.png", description: "" }, plug: { plugCategoryIdentifier: "enhancements.v2_tuning" }, investmentStats: inv.map(([statTypeHash, value]) => ({ statTypeHash, value })) });
  o[7423] = plugAjust("Ajustement : mêlée vers classe", [[8802, 5], [8805, -5]]);
  o[7424] = plugAjust("Ajustement équilibré", []);
}
const { db } = creerFausseDb(defs, { ralentirBalayage: params.has("lent") ? 15 : 0 });   // ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) : `?lent` ralenti le balayage des saisons, comme dans entree-inventaire.tsx.
// FR : ⚠️ AJOUT (25/12/2026, C2-4b) - `?anglais` : fausse base ANGLAISE (mêmes hashs, noms traduits) passée à PageForge, pour tester la recherche en anglais (différence (c)). ⚠️ CHANGÉ (26/12/2026, C2-6b, relecture PR #154) : `?anglaisEnRetard` construit la MÊME base mais ne la fournit qu'au moment où le test appelle `window.__chargerAnglais()` (après la construction de l'index FR). / EN: ⚠️ ADDED - `?anglais`: fake ENGLISH base (same hashes, translated names) passed to PageForge. ⚠️ CHANGED - `?anglaisEnRetard` builds the SAME base but only provides it when the test calls `window.__chargerAnglais()`.
const dbEnBase = (params.has("anglais") || params.has("anglaisEnRetard")) ? creerFausseDb((() => {
  const defsEn = structuredClone(defs);
  const objets = defsEn[T_OBJET] as Record<number, { displayProperties?: { name?: string } }>;
  if (objets[5001]) objets[5001].displayProperties = { ...objets[5001].displayProperties, name: "Test rifle" };
  if (objets[5002]) objets[5002].displayProperties = { ...objets[5002].displayProperties, name: "Test rocket launcher" };
  if (objets[5003]) objets[5003].displayProperties = { ...objets[5003].displayProperties, name: "Test bow" };
  // FR : ⚠️ AJOUT (26/12/2026, C2-6b) - avec `?reference` : les NOMS ANGLAIS des perks de référence (6501 « Rampage », 6502 « Master of Arms », 6503 « Devour »), mêmes hashs. / EN: ⚠️ ADDED - with `?reference`: ENGLISH names of the reference perks, same hashes.
  if (params.has("reference")) for (const [h, nom] of [[6501, "Rampage"], [6502, "Master of Arms"], [6503, "Devour"]] as Array<[number, string]>) {
    if (objets[h]) objets[h].displayProperties = { ...objets[h].displayProperties, name: nom };
  }
  return defsEn;
})()).db : null;
(window as unknown as { __reseau: { url: string; methode: string }[] }).__reseau = [];   // ⚠️ v0.4.6 : journal des appels réseau (la Forge ne doit jamais écrire chez Bungie)
(window as unknown as { fetch: unknown }).fetch = async (url: string, init?: { method?: string }) => {
  (window as unknown as { __reseau: { url: string; methode: string }[] }).__reseau.push({ url: String(url), methode: init?.method ?? "GET" });
  const reponse = (corps: unknown, status = 200) => ({ ok: status === 200, status, json: async () => corps, text: async () => JSON.stringify(corps) });
  if (!String(url).includes("components=800")) return reponse({ ErrorCode: 1, Response: {} });
  if (params.get("collections") === "erreur") return reponse({ ErrorCode: 5, ErrorStatus: "SystemDisabled" }, 503);
  return reponse({ ErrorCode: 1, Response: { profileCollectibles: { data: { collectibles: { "9001": { state: 0 }, "9002": { state: 1 }, "9101": { state: 0 }, "9102": { state: 1 }, "9103": { state: 0 }, "9104": { state: 0 } } } }, characterCollectibles: { data: {} } } });
};
// FR : ⚠️ AJOUT (13/10/2026, v0.4.6) - `?inventaire` : de fausses ARMES POSSÉDÉES qui correspondent au faux Manifest : « Fusil à paliers » (5010, roll réel : Canon X, Chargeur X AMÉLIORÉ, Trait P, Crosse de contrepoids : une arme « améliorée »), « Fusil d'essai » (5001, sans roll réel connu), un lance-roquettes au Coffre et une ARMURE (écartée de la liste). / EN: ⚠️ ADDED - fake owned weapons matching the fake Manifest.
if (params.has("inventaire")) {
  const base = { stats: {}, isExotic: false, rarete: "Légendaire", icone: "https://www.bungie.net/icons/x.png" };
  (window as unknown as { __piecesForge: unknown[] }).__piecesForge = [
    { ...base, itemHash: 5010, itemInstanceId: "w1", nom: "Fusil à paliers", slot: "energie", typeArme: "Fusil à impulsion", origine: "titan", equipe: true, perkHashes: [6901, 6912, 6921, 6931], perksParColonne: [{ socketIndex: 1, hash: 6901 }, { socketIndex: 2, hash: 6912 }, { socketIndex: 3, hash: 6921 }, { socketIndex: 4, hash: 6931 }],
      // FR : ⚠️ v0.4.7 - perks DISPONIBLES sur cet exemplaire (composant 310) : canons : seulement le réel ; chargeurs : le réel (amélioré) et « Chargeur abandonné » ; traits : seulement le réel ; mods : la crosse et « Stabilité améliorée ». / EN: perks available on this instance.
      plugsDisponiblesParColonne: { 1: [6901], 2: [6912, 6913], 3: [6921], 4: [6931, 6933] } },
    { ...base, itemHash: 5001, itemInstanceId: "w2", nom: "Fusil d'essai", slot: "energie", typeArme: "Fusil à impulsion", origine: "coffre", perkHashes: [] },
    { ...base, itemHash: 5002, itemInstanceId: "w3", nom: "Lance-roquettes d'essai", slot: "lourde", typeArme: "Lance-roquettes", origine: "chasseur", isExotic: true, equipe: false, perkHashes: [], plugsDisponiblesParColonne: {} },   // ⚠️ v0.4.7 : `{}` = lu, aucune alternative sur cet exemplaire (w2 n'a PAS le champ : non lu)
    // FR : ⚠️ AJOUT (26/12/2026, C2-6b) - avec `?reference` : w9, exemplaire possédé de l'arme de référence 5101 dont la perk TIRÉE est 6501 (« Frénésie » / « Rampage » en anglais), pour le contrôle « perk:rampage » en mode « tirées ». / EN: ⚠️ ADDED - with `?reference`: w9, an owned 5101 whose drawn perk is 6501, for the "perk:rampage" control in "drawn" mode.
    ...(params.has("reference") ? [
      { ...base, itemHash: 5101, itemInstanceId: "w9", nom: "Fusil à pompe solaire référence", slot: "energie", typeArme: "Fusil à pompe", origine: "coffre", perkHashes: [6501], perksParColonne: [{ socketIndex: 1, hash: 6501 }] },
    ] : []),
    // FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - avec `?faconnees` : deux armes FAÇONNÉES (« forgées ») : w4 reconnue par le HASH connu du perk « Arme façonnée » (4029346515), w5 par son NOM (autre hash, défini dans le faux Manifest). / EN: ⚠️ ADDED - two crafted weapons: by known hash and by name.
    ...(params.has("faconnees") ? [
      { ...base, itemHash: 5001, itemInstanceId: "w4", nom: "Mitrailleuse façonnée d'essai", slot: "energie", typeArme: "Mitrailleuse", origine: "titan", perkHashes: [4029346515], plugsDisponiblesParColonne: {} },
      { ...base, itemHash: 5001, itemInstanceId: "w5", nom: "Fusil façonné d'essai (par le nom)", slot: "cinetique", typeArme: "Fusil à impulsion", origine: "coffre", perkHashes: [7777], plugsDisponiblesParColonne: {} },
    ] : []),
    // FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - avec `?exotique` (en plus de `?faconnees`) : une EXOTIQUE façonnée (w6), pour prouver que l'icône ne dépend pas de la rareté (quelques exotiques sont façonnables). / EN: ⚠️ ADDED - a crafted EXOTIC, to prove the icon does not depend on rarity.
    // FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - avec `?sansimage` (en plus de `?faconnees`) : une arme façonnée SANS image (w7) : la liste de la Forge réserve la place de la vignette et l'icône s'y pose quand même. / EN: ⚠️ ADDED - a crafted weapon without image.
    ...(params.has("faconnees") && params.has("sansimage") ? [
      { ...base, icone: undefined, itemHash: 5001, itemInstanceId: "w7", nom: "Façonnée sans image", slot: "energie", typeArme: "Fusil à impulsion", origine: "titan", perkHashes: [4029346515], plugsDisponiblesParColonne: {} },
    ] : []),
    // FR : ⚠️ AJOUT (14/10/2026, v0.4.11) - avec `?faconnees&pool` : « Mesure corrective d'essai » (w8, hash 5020) : arme façonnée dont la liste directe n'a qu'un perk par colonne alors qu'un pool existe derrière ; son roll réel : un canon, un chargeur et un trait 1 du pool, un trait 2 (7249) ABSENT de toute source. / EN: ⚠️ ADDED - a crafted weapon hiding a pool behind a one-perk list.
    ...(params.has("faconnees") && params.has("pool") ? [
      { ...base, itemHash: 5020, itemInstanceId: "w8", nom: "Mesure corrective d'essai", slot: "energie", typeArme: "Mitrailleuse", origine: "titan", equipe: true, perkHashes: [7201, 7212, 7222, 7231, 7249, 4029346515], perksParColonne: [{ socketIndex: 0, hash: 7201 }, { socketIndex: 1, hash: 7212 }, { socketIndex: 2, hash: 7222 }, { socketIndex: 3, hash: 7231 }, { socketIndex: 4, hash: 7249 }, { socketIndex: 5, hash: 4029346515 }], plugsDisponiblesParColonne: { 1: [7212], 2: [7222], 3: [7231], 4: [7249] } },
    ] : []),
    ...(params.has("faconnees") && params.has("exotique") ? [
      { ...base, itemHash: 5002, itemInstanceId: "w6", nom: "Exotique façonnée d'essai", slot: "lourde", typeArme: "Lance-roquettes", origine: "chasseur", isExotic: true, perkHashes: [4029346515], plugsDisponiblesParColonne: {} },
    ] : []),
    { ...base, itemHash: 5005, itemInstanceId: "c1", nom: "Casque d'essai", slot: "casque", origine: "arcaniste", classeRequise: "arcaniste", perkHashes: [] },
    // FR : ⚠️ AJOUT (15/10/2026, v0.4.12) - avec `?armures` : trois ARMURES à emplacements (le casque « c1 » ci-dessus n'a AUCUN emplacement lu : cas limite) : a1 un casque de bastion de Titan (statistiques 20/10/15/8/12/25 ; un emplacement de mod à trois plugs, un d'ajustement à deux, un cosmétique), a2 un plastron EXOTIQUE d'Arcaniste au Coffre, a3 une marque de classe de Chasseur (rien de modifiable). / EN: ⚠️ ADDED - three armor pieces with sockets.
    ...(params.has("armures") ? [
      { ...base, itemHash: 5301, itemInstanceId: "a1", nom: "Casque de bastion d'essai", slot: "casque", classeRequise: "titan", origine: "titan", equipe: true, typeArmure: "Casque", stats: { sante: 20, melee: 10, grenade: 15, super: 8, classe: 12, arme: 25 }, perkHashes: [7401, 7402, 7411, 7421, 7431], perksParColonne: [{ socketIndex: 0, hash: 7401 }, { socketIndex: 1, hash: 7402 }, { socketIndex: 2, hash: 7411 }, { socketIndex: 3, hash: 7421 }, { socketIndex: 4, hash: 7431 }], plugsDisponiblesParColonne: { 0: [7401], 1: [7402], 2: [7411, 7412, 7413], 3: [7421, 7422, 7423, 7424], 4: [7431, 7432, 7433] } },
      { ...base, itemHash: 5302, itemInstanceId: "a2", nom: "Plastron exotique d'essai", slot: "torse", classeRequise: "arcaniste", origine: "coffre", isExotic: true, rarete: "Exotique", typeArmure: "Torse", stats: { sante: 30, melee: 5, grenade: 5, super: 20, classe: 10, arme: 20 }, perkHashes: [7401, 7441, 7412], perksParColonne: [{ socketIndex: 0, hash: 7401 }, { socketIndex: 1, hash: 7441 }, { socketIndex: 2, hash: 7412 }], plugsDisponiblesParColonne: { 0: [7401], 1: [7441], 2: [7411, 7412, 7413] } },
      { ...base, itemHash: 5303, itemInstanceId: "a3", nom: "Marque de classe d'essai", slot: "marque", classeRequise: "chasseur", origine: "chasseur", typeArmure: "Marque de classe", perkHashes: [7441], perksParColonne: [{ socketIndex: 0, hash: 7441 }], plugsDisponiblesParColonne: { 0: [7441] } },
    ] : []),
  ];
}
// FR : ⚠️ AJOUT (24/10/2026) - `?inventaire&armures&energie` : de l'ÉNERGIE sur les armures d'essai (capacité et énergie utilisée de l'exemplaire) pour le DIAGNOSTIC des coûts d'énergie des mods. Le casque « a1 » : capacité 10, 3 utilisés (= son mod de santé à 3 + son ajustement à 0 : AUCUN écart) ; le plastron « a2 » : capacité 11 (Artifice), 4 utilisés alors que son mod de classe coûte 1 (ÉCART voulu) ; la marque « a3 » et le casque « c1 » : aucune énergie (non lue). EN: ⚠️ ADDED - energy on the test armors for the energy-cost diagnostic.
if (params.has("energie") && params.has("inventaire")) {
  const energieParId: Record<string, { capacite: number; utilisee: number }> = { a1: { capacite: 10, utilisee: 3 }, a2: { capacite: 11, utilisee: 4 } };
  const w = window as unknown as { __piecesForge: Array<{ itemInstanceId?: string }> };
  w.__piecesForge = w.__piecesForge.map((p) => (p.itemInstanceId && energieParId[p.itemInstanceId] ? { ...p, energie: energieParId[p.itemInstanceId] } : p));
}
// ⚠️ AJOUT (01/01/2027, nettoyage, N4b-3) : avec `?armures&faconnees`, la marque a3 porte aussi le perk « Arme façonnée » (4029346515) : une ARMURE ne doit PAS recevoir l'icône (transposé de entree-inventaire.tsx, où f3 jouait ce rôle).
if (params.has("armures") && params.has("faconnees")) {
  const a3 = ((window as unknown as { __piecesForge?: Array<{ itemInstanceId?: string; perkHashes?: number[] }> }).__piecesForge ?? []).find((p) => p.itemInstanceId === "a3");
  if (a3) a3.perkHashes = [...(a3.perkHashes ?? []), 4029346515];
}
const membership = params.has("sansCompte") ? null : { membershipId: "1", membershipType: 3, displayName: "Test#1234" };
// FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - avec `?inventaire` : (1) un ESPION joue le rôle de la page principale : il lit le MÊME magasin de simulations (`useSimulations`) et applique la simulation à un build qui contient « Fusil à paliers » ; il montre combien d'armes sont simulées et les perks qui seraient comptés dans le score : si l'espion réagit au clic dans la Forge, le score réagit aussi ; (2) `onAjouterAuBuild` / `idsDansBuild` / `onRetour` sont fournis et notés (`window.__ajoutsBuild`, `window.__retours`) ; (3) `?cible=1` : la page arrive comme depuis un bouton « Forge » (arme w1 à ouvrir). / EN: ⚠️ ADDED - spy component reading the same simulation store, and callbacks for the Build/return buttons.
const w1 = ((window as unknown as { __piecesForge?: Record<string, unknown>[] }).__piecesForge ?? [])[0];
function Espion() {
  const simulations = useSimulations();
  const a1 = ((window as unknown as { __piecesForge?: Record<string, unknown>[] }).__piecesForge ?? []).find((p) => p.itemInstanceId === "a1");   // ⚠️ v0.4.12 : une ARMURE dans le build surveillé
  const b = appliquerSimulations({ ...structuredClone(demoBuild), armes: [w1 as never], ...(a1 ? { armure: [structuredClone(a1) as never] } : {}) }, simulations, db);   // ⚠️ 27/10/2026 : AVEC le Manifest, exactement comme `DashboardPage` (les statistiques de l'armure simulée sont recalculées)
  const armure0 = (b as unknown as { armure?: { perkHashes: number[]; stats: Record<string, number> }[] }).armure?.[0];
  return <p data-espion="" data-simulees={nbArmesSimulees(b)} data-hashes={b.armes[0].perkHashes.join(",")} data-armure-hashes={armure0 ? armure0.perkHashes.join(",") : ""} data-armure-stats={armure0 ? JSON.stringify(armure0.stats) : ""} style={{ fontSize: "0.7rem" }}>espion : {nbArmesSimulees(b)} arme(s) simulée(s)</p>;
}
type MemoireTest = { ou: "collection" | "inventaire" | "souhaits"; quoi: "armes" | "armures" };

// FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c1) - `?inactif` : sonde montant `useExplorationCollectionArmes` avec `actif: false` : AUCUN chargement (catalogue, collections du compte, index) ne doit être lancé (0 appel réseau), et le hook rend null partout. / EN: ⚠️ ADDED - `?inactif`: probe mounting `useExplorationCollectionArmes` with `actif: false`: NO load (catalog, account collections, index) may start (0 network calls), and the hook returns null everywhere.
function SondeHookInactif() {
  const r = useExplorationCollectionArmes({ db, dbEn: dbEnBase, membership, actif: false });
  const toutNull = r.armes === null && r.lues === 0 && r.obtenus === null && r.explorables === null && r.contexte === null && r.indexRecherche === null && !r.indexEnCours ? "1" : "0";
  (window as unknown as { __hookInactif?: unknown }).__hookInactif = r;
  return <p data-sonde-inactif="" data-tout-null={toutNull}>sonde hook inactif</p>;
}

function Hote() {
  const inventaire = params.has("inventaire");
  // FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-3) - la mémoire et le provider ne sont activés que par `?memoireForge`, pour ne pas changer les anciens scénarios `?inventaire`. / EN: ⚠️ CHANGED - memory and provider are enabled only by `?memoireForge`, leaving legacy `?inventaire` scenarios unchanged.
  const memoireActive = params.has("memoireForge");
  // FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-3, relecture) - `?inventaireDiffere` laisse la lecture en cours au montage puis la termine après 1 s. / EN: ⚠️ ADDED - `?inventaireDiffere` keeps the read pending at mount, then completes it after 1 s.
  const inventaireDiffere = params.has("inventaireDiffere");
  // FR : ⚠️ AJOUT (01/01/2027, nettoyage, N4b-4a, correction de relecture PR #185) - `?inventaireErreur` : état « erreur » de l'inventaire partagé (lecture échouée) : objets null, enCours faux → le bouton TEXTE « Charger mon inventaire » est affiché et aucun visuel `[data-actualiser-inventaire]`. / EN: `?inventaireErreur`: shared-inventory "error" state (failed read): null items, not loading → text button shown, no refresh artwork.
  const inventaireErreur = params.has("inventaireErreur");
  const [inventairePret, setInventairePret] = useState(!inventaireDiffere && !inventaireErreur);
  useEffect(() => {
    if (!inventaireDiffere) return;
    const minuteur = window.setTimeout(() => setInventairePret(true), 1000);
    return () => window.clearTimeout(minuteur);
  }, [inventaireDiffere]);
  const [ids, setIds] = useState<Set<string>>(new Set());
  const [cible, setCible] = useState<{ piece: never; origine: "analyseur"; demande: number } | null>(params.has("cible") ? { piece: (((window as unknown as { __piecesForge?: { itemInstanceId?: string }[] }).__piecesForge ?? []).find((x) => x.itemInstanceId === params.get("cible")) ?? w1) as never, origine: "analyseur", demande: 1 } : null);
  // FR : ⚠️ RETIRÉ (28/12/2026, ergonomie lot C2, C2-9b1) - l'état `demande` (`?demandeOptimiseur`) : la Forge ne reçoit plus de demande d'optimiseur (l'optimiseur est la vue `optimiseur`). / EN: ⚠️ REMOVED - no more optimizer request for the Forge.
  const [demandeSimulations, setDemandeSimulations] = useState<{ objet: "armes" | "armures"; demande: number } | undefined>(undefined);
  const [memoire, setMemoire] = useState<MemoireTest | null>(null);
  const [vue, setVue] = useState<"forge" | "autre">("forge");
  // FR : ⚠️ AJOUT (28/12/2026, BUG-PERKS-FACONNEES-INVENTAIRE, C2-4 ter) - `?demande=<texte>` : demande « Voir dans la Forge » arrivée toute faite (lien du bloc compact), SANS aucune saisie : PageForge reçoit `demandeRecherche` avec les réglages par défaut. / EN: `?demande=<text>`: an arriving "See in Forge" request, with NO typing.
  const demandeRecherche: DemandeRechercheForge | null = params.has("demande") ? { ou: "inventaire", quoi: "armes", texte: params.get("demande") ?? "", reglages: REGLAGES_ARMES_PAR_DEFAUT, demande: 1 } : null;
  // FR : ⚠️ AJOUT (26/12/2026, C2-6b, relecture PR #154) - `?anglaisEnRetard` : la fausse base anglaise n'est fournie à PageForge qu'au moment où le test appelle `window.__chargerAnglais()` — simulant le chargement en arrière-plan qui arrive APRÈS la construction de l'index FR. / EN: ⚠️ ADDED - `?anglaisEnRetard`: the fake English base is given to PageForge only when the test calls `window.__chargerAnglais()` — simulating the background load arriving AFTER the FR index was built.
  const [dbEn, setDbEn] = useState<Database | null>(params.has("anglaisEnRetard") ? null : dbEnBase);
  useEffect(() => {
    if (!params.has("anglaisEnRetard") || !dbEnBase) return;
    (window as unknown as { __chargerAnglais?: () => void }).__chargerAnglais = () => setDbEn(dbEnBase);
  }, []);
  const w = window as unknown as { __ajoutsBuild: string[]; __retours: number; __demandeTraitee?: number };
  w.__ajoutsBuild = w.__ajoutsBuild ?? []; w.__retours = w.__retours ?? 0;
  const partage: InventairePartage = {
    etat: inventaireErreur ? "erreur" : inventairePret ? "pret" : "en-cours",   // ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a) : `?inventaireErreur` → état « erreur »
    objets: !inventaireErreur && inventairePret ? ((window as unknown as { __piecesForge?: GearPiece[] }).__piecesForge ?? []) : null,
    chargeA: !inventaireErreur && inventairePret ? new Date(0) : null,
    erreur: inventaireErreur ? new Error("Échec simulé de la lecture de l'inventaire.") : null,   // ⚠️ AJOUT (01/01/2027, nettoyage, N4b-4a)
    charger: async () => {},
    marquerPerime: () => {},
  };
  const contenu = (
    <div className="app-shell" data-memoire-forge={memoire ? `${memoire.ou}/${memoire.quoi}` : ""} data-inventaire-etat={partage.etat}>
      <div data-controles-navigation="">
        <button type="button" data-vue-forge="" onClick={() => setVue("forge")}>Ouvrir la Forge</button>
        <button type="button" data-vue-autre="" onClick={() => setVue("autre")}>Quitter la Forge</button>
        {inventaire && <button type="button" data-demander-simulations="" onClick={() => setDemandeSimulations({ objet: params.get("simulations") === "armures" ? "armures" : "armes", demande: Date.now() })}>Voir les simulations</button>}
      </div>
      {/* FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c1) - `?inactif` : la sonde remplace PageForge (contrôle « actif: false » : aucun chargement, hook null). / EN: ⚠️ CHANGED - `?inactif`: the probe replaces PageForge (the "actif: false" control: no load, hook null). */}
      {vue === "forge" && (params.has("inactif") ? <SondeHookInactif /> : <PageForge db={params.has("sansManifest") ? null : db} dbEn={dbEn} membership={membership}
        memoire={memoireActive ? memoire : null} onMemoire={memoireActive ? setMemoire : undefined}
        onLireLore={params.has("lore") ? (h: number, n: string) => ((window as unknown as { __lore: unknown[] }).__lore ??= []).push([h, n]) : undefined}
        demandeVoirSimulations={demandeSimulations}
        demandeRecherche={demandeRecherche}   // ⚠️ AJOUT (28/12/2026, C2-4 ter) : `?demande=<texte>`. / EN: `?demande=<text>`.
        {...(inventaire ? { cible, onRetour: () => { w.__retours++; setCible(null); }, onAjouterAuBuild: (p: { itemInstanceId?: string }) => { w.__ajoutsBuild.push(p.itemInstanceId ?? "?"); setIds((x) => new Set([...x, p.itemInstanceId ?? "?"])); }, idsDansBuild: ids } : {})} />)}   {/* ⚠️ RETIRÉ (28/12/2026, C2-9b1) : demandeOptimiseur / onDemandeOptimiseurTraitee. / EN: removed. */}
      {vue === "autre" && <p data-vue-autre-contenu="">Autre vue de test</p>}
      {inventaire && <Espion />}
    </div>
  );
  return inventaire && memoireActive ? <InventairePartageContext.Provider value={partage}>{contenu}</InventairePartageContext.Provider> : contenu;
}
createRoot(document.getElementById("racine")!).render(<ConfirmationProvider><Hote /><InfobulleGlobale /></ConfirmationProvider>);
(window as unknown as { __pret: boolean }).__pret = true;
