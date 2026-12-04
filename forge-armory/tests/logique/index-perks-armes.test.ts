// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, LOT 3 de la spec « armes : statistiques, recherche par perks, Clarity ») - TEST de l'index « arme → perks possibles par colonne » et de la recherche par perks (logique « ET », colonnes différentes ou non, perks améliorées dédoublonnées, suggestions, colonnes cosmétiques exclues, construction par morceaux avec progression, cache par Manifest). Construit à partir de `obtenirOptionsToutesColonnes` (MÊME fonction que la popup Détails, non modifiée), sur un faux Manifest. EN: ADDED - tests for the perk index and perk search (lot 3).
import { construireIndexPerksArmes, correspondPerks, suggestionsPerks } from "../../src/lib/manifest/indexPerksArmes";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers, ajouterArmeAmelioree } from "./fixtures/fauxManifest";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 700)); };
const sansPause = async () => {};

const defs = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defs);   // arme 5010 : canons (col 1), chargeurs (col 2), traits (col 3), mods (col 4), colonne cosmétique (col 5), origine (col 6)
ajouterArmeAmelioree(defs);          // arme 5009 : « Trait 1a » + sa version AMÉLIORÉE (même nom, autre hash) dans la colonne 1
const { db, requetes } = creerFausseDb(defs);
const HASHES = [5001, 5002, 5003, 5009, 5010];

// ---------- construction par morceaux + cache ----------
const progression: number[] = [];
const index = await construireIndexPerksArmes(db as never, HASHES, { tailleLot: 2, pause: sansPause, onProgression: (n) => progression.push(n) });
ok("CONSTRUCTION PAR MORCEAUX : la progression est annoncée en cours de route et se termine au nombre d'armes lues", progression.length >= 2 && progression[progression.length - 1] === HASHES.length, progression);
const avant = requetes.length;
const encore = await construireIndexPerksArmes(db as never, HASHES, { pause: sansPause });
ok("MIS EN CACHE par Manifest : second appel = même index, aucune relecture", encore === index && requetes.length === avant, [encore === index, requetes.length - avant]);

// ---------- contenu de l'index ----------
const e5010 = index.armes[5010];
ok("INDEX : arme 5010 → perks possibles PAR COLONNE (prises 0 à 4 et 6), clés = noms normalisés", !!e5010 && JSON.stringify(e5010.colonnes[1]) === '["canon x","canon y"]' && JSON.stringify(e5010.colonnes[2]) === '["chargeur x","chargeur abandonne"]' && JSON.stringify(e5010.colonnes[3]) === '["trait p","trait q"]' && JSON.stringify(e5010.colonnes[4]) === '["crosse de contrepoids","stabilite amelioree"]', e5010?.colonnes);
ok("LES COLONNES COSMÉTIQUES NE SONT JAMAIS INDEXÉES : la prise 5 (« Souvenir du champion ») est absente de l'index de 5010", !!e5010 && !(5 in e5010.colonnes), e5010?.colonnes);
ok("PERK AMÉLIORÉE = MÊME PERK : 5009 a « Trait 1a » UNE SEULE FOIS dans sa colonne (base 6301 + améliorée 6310, même nom) ; et une seule entrée « trait 1a » dans les suggestions", JSON.stringify(index.armes[5009]?.colonnes[1]) === '["trait 1a","trait 1b"]' && index.perks.filter((p) => p.cle === "trait 1a").length === 1, [index.armes[5009]?.colonnes[1], index.perks.filter((p) => p.cle === "trait 1a")]);

// ---------- recherche « ET » ----------
ok("ET, colonnes différentes (défaut) : « Canon X » + « Trait P » → 5010 sort (prises 1 et 3 distinctes)", correspondPerks(index, 5010, ["canon x", "trait p"], true));
ok("ET, colonnes différentes : « Canon X » + « Canon Y » → 5010 NE sort PAS (tous deux en prise 1)", !correspondPerks(index, 5010, ["canon x", "canon y"], true));
ok("case DÉCOCHÉE : « Canon X » + « Canon Y » → 5010 sort (même colonne autorisée)", correspondPerks(index, 5010, ["canon x", "canon y"], false));
ok("PAS UN XNOR : une perk inconnue ne fait sortir aucune arme ; une arme sans aucune des perks non plus (5002)", !correspondPerks(index, 5010, ["canon x", "perk inexistante"], true) && !correspondPerks(index, 5002, ["canon x", "trait p"], true));
ok("une perk améliorée est trouvée PAR SON NOM : « Trait 1a » → 5009", correspondPerks(index, 5009, ["trait 1a"], true));
ok("arme hors index → aucune correspondance", !correspondPerks(index, 9999, ["canon x"], true));

// ---------- suggestions ----------
const sugg = suggestionsPerks(index, "tra");
ok("SUGGESTIONS à partir de 2 lettres, noms FR du Manifest, dédoublonnées : « tra » propose trait 1a, trait p, trait q…", sugg.length >= 3 && sugg.some((p) => p.cle === "trait 1a" && p.nom === "Trait 1a") && sugg.some((p) => p.cle === "trait p") && sugg.some((p) => p.cle === "trait q"), sugg);
ok("moins de 2 lettres → aucune suggestion ; limite respectée", suggestionsPerks(index, "t").length === 0 && suggestionsPerks(index, "a", 3).length <= 3);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
