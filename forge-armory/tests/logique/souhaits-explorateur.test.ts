// FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-5b) - tests des aides PURES de la vue Souhaits sur l'explorateur des armes (`souhaitsVersExplorables`, `filtrerSections`). / EN: ⚠️ ADDED (2026-12-26, ergonomics lot C2, C2-5b) - tests of the PURE Wishlist-on-weapon-explorer helpers.
import { filtrerSections, souhaitsVersExplorables } from "../../src/lib/souhaits/explorateur";
import type { ArmeCatalogue } from "../../src/lib/manifest/catalogueArmes";
import { CATEGORIES_ARME, type Souhait } from "../../src/lib/souhaits/stockage";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 900)); };
const idem = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const catalogue: ArmeCatalogue[] = [
  { hash: 5001, nom: "Fusil d'essai", nomNormalise: "fusil d'essai", type: "Fusil à impulsion", slot: "energie", rarete: "Légendaire", estExotique: false, element: "solaire", armature: "Adaptatif", collectibleHash: 9001 },
  { hash: 5002, nom: "Lance-roquettes d'essai", nomNormalise: "lance-roquettes d'essai", type: "Lance-roquettes", slot: "lourde", rarete: "Exotique", estExotique: true, element: "arc", collectibleHash: 9002 },
  { hash: 5010, nom: "Fusil à paliers", nomNormalise: "fusil a paliers", type: "Fusil à impulsion", slot: "energie", rarete: "Légendaire", estExotique: false, element: null, armature: "À paliers", collectibleHash: 9010 },
];
const parHash = new Map(catalogue.map((a) => [a.hash, a]));
const nomsEn = new Map<number, string>([[5001, "Test rifle"], [5010, "Tiered rifle"]]);

const SHOUHAITS: Souhait[] = [
  { id: "s1", hashArme: 5003, nomArme: "Arc d'essai", categorie: "cinetique", perksVisées: { 1: 6101 }, ajouteLe: "2026-12-26T00:00:00.000Z" },   // ABSENT du catalogue
  { id: "s2", hashArme: 5001, nomArme: "Fusil d'essai", categorie: "energie", perksVisées: { 2: 6201, 3: 6301 }, ajouteLe: "2026-12-26T00:00:01.000Z" },
  { id: "s3", hashArme: 5002, nomArme: "Lance-roquettes d'essai", categorie: "lourde", perksVisées: { 1: 6801 }, ajouteLe: "2026-12-26T00:00:02.000Z" },
  { id: "s4", hashArme: 5010, nomArme: "Fusil à paliers", categorie: "energie", perksVisées: { 1: 6901 }, ajouteLe: "2026-12-26T00:00:03.000Z" },
];

// --- souhaitsVersExplorables ---
const ex = souhaitsVersExplorables(SOUHAITS, parHash, nomsEn);
ok("souhaitsVersExplorables : cle = id du souhait, hash = hashArme, dans l'ordre des souhaits", idem(ex.map((a) => [a.cle, a.hash]), [["s1", 5003], ["s2", 5001], ["s3", 5002], ["s4", 5010]]), ex.map((a) => [a.cle, a.hash]));
ok("souhait présent au catalogue : nom, type, slot, rareté, élément, archétype empruntés au catalogue", ex[1].nom === "Fusil d'essai" && ex[1].type === "Fusil à impulsion" && ex[1].slot === "energie" && ex[1].rarete === "Légendaire" && ex[1].element === "solaire" && ex[1].archetype === "Adaptatif", ex[1]);
ok("souhait ABSENT du catalogue : nom figé du souhait, slot replié sur la catégorie, élément null, type/archétype/rareté absents", ex[0].nom === "Arc d'essai" && ex[0].slot === "cinetique" && ex[0].element === null && ex[0].type === undefined && ex[0].archetype === undefined && ex[0].rarete === undefined, ex[0]);
ok("nomAnglais lu dans la table hash → nom anglais quand elle est fournie (5001, 5010), absent sinon (5003, 5002)", ex[1].nomAnglais === "Test rifle" && ex[3].nomAnglais === "Tiered rifle" && ex[0].nomAnglais === undefined && ex[2].nomAnglais === undefined, ex.map((a) => a.nomAnglais));
ok("sans table de noms anglais : nomAnglais absent partout", souhaitsVersExplorables(SOUHAITS, parHash).every((a) => a.nomAnglais === undefined));
ok("aucun champ propre Inventaire/Collection (lieu, façonnée, simulee, obtention, dansCollections) n'est renseigné", ex.every((a) => a.lieu === undefined && a.faconnee === undefined && a.simulee === undefined && a.obtention === undefined && a.dansCollections === undefined));

// --- filtrerSections ---
const ids = (sections: { categorie: string; souhaits: Souhait[] }[]) => sections.map((g) => [g.categorie, g.souhaits.map((s) => s.id)]);
const repos = filtrerSections(SOUHAITS, null);
ok("filtrerSections(null) = écran de repos : 3 sections dans l'ordre cinétique → énergie → lourde, compteurs intacts", idem(ids(repos), [["cinetique", ["s1"]], ["energie", ["s2", "s4"]], ["lourde", ["s3"]]]) && repos[1].libelle === "Armes énergétiques", ids(repos));
ok("filtrerSections(null) sur liste vide : aucune section", filtrerSections([], null).length === 0);
const filtre = filtrerSections(SOUHAITS, new Set(["s1", "s3"]));
ok("filtre actif : seules les sections avec un souhait passant, ordre de classerSouhaits gardé (pas l'ordre alphabétique)", idem(ids(filtre), [["cinetique", ["s1"]], ["lourde", ["s3"]]]), ids(filtre));
ok("filtre actif : une section sans aucun souhait passant est masquée (énergie ici)", !filtre.some((g) => g.categorie === "energie"));
ok("filtre actif : ordre DES SOUHAITS dans la section gardé (s4 avant s2 si le filtre les garde tous les deux dans l'ordre d'origine)", idem(ids(filtrerSections(SOUHAITS, new Set(["s2", "s4"]))), [["energie", ["s2", "s4"]]]), ids(filtrerSections(SOUHAITS, new Set(["s2", "s4"]))));
ok("filtre actif ne gardant personne : aucune section (toutes masquées)", filtrerSections(SOUHAITS, new Set()).length === 0 && filtrerSections(SOUHAITS, new Set(["inconnu"])).length === 0);
ok("filtre actif gardant tout : identique au repos", idem(ids(filtrerSections(SOUHAITS, new Set(SOUHAITS.map((s) => s.id)))), ids(repos)));
ok("CATEGORIES_ARME inchangé (ordre des sections)", idem([...CATEGORIES_ARME], ["cinetique", "energie", "lourde"]));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
