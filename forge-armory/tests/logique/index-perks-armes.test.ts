// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, LOT 3 de la spec « armes : statistiques, recherche par perks, Clarity ») - TEST de l'index « arme → perks possibles par colonne » et de la recherche par perks (logique « ET », colonnes différentes ou non, perks améliorées dédoublonnées, suggestions, colonnes cosmétiques exclues, construction par morceaux avec progression, cache par Manifest). Construit à partir de `obtenirOptionsToutesColonnes` (MÊME fonction que la popup Détails, non modifiée), sur un faux Manifest. EN: ADDED - tests for the perk index and perk search (lot 3).
import { construireIndexPerksArmes, correspondPerks, suggestionsPerks, effetsArme, fusionnerIndexBilingue } from "../../src/lib/manifest/indexPerksArmes";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers, ajouterArmeAmelioree, ajouterArmesReference, manifestArmesReferenceAnglais } from "./fixtures/fauxManifest";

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

// ---------- BUG-INDEX-PERKS-PARTAGE (25/12/2026, C2-4 bis) : base NEUVE, pour ne pas profiter du cache des sections précédentes ----------
// FR : le cache de l'index était par base seule : un second appel avec PLUS d'armes rendait l'index du premier, sans relire. / EN: the index cache was per-DB only: a second call with MORE weapons returned the first index.
const defsB = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defsB); ajouterArmeAmelioree(defsB);
const { db: dbB, requetes: reqB } = creerFausseDb(defsB);
const i1 = await construireIndexPerksArmes(dbB as never, [5009], { tailleLot: 2, pause: sansPause });
const prog2: number[] = [];
const i2 = await construireIndexPerksArmes(dbB as never, [5009, 5010], { tailleLot: 2, pause: sansPause, onProgression: (n) => prog2.push(n) });
ok("BUG-INDEX-PERKS-PARTAGE : le second appel COMPLÈTE l'index avec l'arme manquante 5010 (nouvel objet, pas le premier)", i2 !== i1 && !!i2.armes[5010], [i2 === i1, Object.keys(i2.armes)]);
ok("BUG-INDEX-PERKS-PARTAGE : correspondPerks(index2, 5010, [\"canon x\"], true) === true", correspondPerks(i2, 5010, ["canon x"], true));
ok("BUG-INDEX-PERKS-PARTAGE : suggestionsPerks(index2, \"canon\") propose « Canon X »", suggestionsPerks(i2, "canon").some((p) => p.nom === "Canon X"), suggestionsPerks(i2, "canon"));
ok("BUG-INDEX-PERKS-PARTAGE : 5009 y est toujours, avec les MÊMES colonnes", JSON.stringify(i2.armes[5009]?.colonnes) === JSON.stringify(i1.armes[5009]?.colonnes), [i1.armes[5009]?.colonnes, i2.armes[5009]?.colonnes]);
ok("BUG-INDEX-PERKS-PARTAGE : le second appel ne relit QUE le manquant (progression du 2e appel = 1, pas plus)", prog2.length > 0 && prog2[prog2.length - 1] === 1 && Math.max(...prog2) <= 1, prog2);

// ---------- concurrence : deux appels lancés sans attendre le premier ----------
const defsC = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defsC); ajouterArmeAmelioree(defsC);
const { db: dbC, requetes: reqC } = creerFausseDb(defsC);
const p1 = construireIndexPerksArmes(dbC as never, [5009], { pause: sansPause });
const p2 = construireIndexPerksArmes(dbC as never, [5009, 5010], { pause: sansPause });
const [r1, r2] = await Promise.all([p1, p2]);
const defsD = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defsD); ajouterArmeAmelioree(defsD);
const { db: dbD, requetes: reqD } = creerFausseDb(defsD);
await construireIndexPerksArmes(dbD as never, [5009, 5010], { pause: sansPause });   // coût de référence : lire les deux armes UNE fois
ok("BUG-INDEX-PERKS-PARTAGE concurrence : les deux promesses résolvent et la seconde contient 5010", !!r1.armes[5009] && !!r2.armes[5010], [Object.keys(r1.armes), Object.keys(r2.armes)]);
ok("BUG-INDEX-PERKS-PARTAGE concurrence : aucune arme lue deux fois (nb de requêtes = une seule lecture de chaque arme)", reqC.length === reqD.length, [reqC.length, reqD.length]);

// ---------- BUG-INDEX-PERKS-PARTAGE, relecture PR #149 : chemin d'échec (base neuve à chaque fois) ----------
// 1. échec isolé d'un complément : le cache doit revenir au dernier index valide
const defsE = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defsE); ajouterArmeAmelioree(defsE);
const { db: dbE } = creerFausseDb(defsE);
const e1 = await construireIndexPerksArmes(dbE as never, [5009], { pause: sansPause });
let eRejetee = false;
await construireIndexPerksArmes(dbE as never, [5009, 5010], { tailleLot: 1, pause: async () => { throw new Error("boom"); } }).catch(() => { eRejetee = true; });
const e3 = await construireIndexPerksArmes(dbE as never, [5009], { pause: sansPause });
const e4 = await construireIndexPerksArmes(dbE as never, [5009, 5010], { pause: sansPause });
ok("ÉCHEC ISOLÉ : le complément qui échoue est rejeté, puis [5009] rend l'index valide d'avant (même objet), puis [5009, 5010] avec pause normale se résout et contient 5010", eRejetee && e3 === e1 && !!e3.armes[5009] && !(5010 in e3.armes) && e4 !== e1 && !!e4.armes[5010], [eRejetee, e3 === e1, Object.keys(e3.armes), Object.keys(e4.armes)]);

// 2. le cas du défaut : A échoue, B a été lancé juste après sans attendre A
const defsF = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defsF); ajouterArmeAmelioree(defsF);
const { db: dbF } = creerFausseDb(defsF);
await construireIndexPerksArmes(dbF as never, [5009], { pause: sansPause });
let aRejetee = false;
const pA = construireIndexPerksArmes(dbF as never, [5009, 5010], { tailleLot: 1, pause: async () => { throw new Error("boom A"); } }).catch(() => { aRejetee = true; });
const pB = construireIndexPerksArmes(dbF as never, [5009, 5010, 5001], { pause: sansPause });   // lancé sans attendre A
const rB = await pB;
const f3 = await construireIndexPerksArmes(dbF as never, [5009], { pause: sansPause });
await pA;
ok("ÉCHEC SUIVI D'UN APPEL LANCÉ : A est rejeté, B (lancé sans attendre A) se résout et contient 5010 et 5001, puis [5009] se résout sur l'index valide", aRejetee && !!rB.armes[5010] && !!rB.armes[5001] && !!f3.armes[5009] && !(f3 instanceof Error), [aRejetee, Object.keys(rB.armes), Object.keys(f3.armes)]);

// ---------- C2-4b : descriptions des perks (effet:) ----------
// FR : ⚠️ AJOUT (25/12/2026, C2-4b) - `descriptions` : clé de perk normalisée → description normalisée (première non vide ; base et améliorée partagent la clé). `effetsArme` : descriptions des perks de toutes les colonnes de l'arme. / EN: ⚠️ ADDED - `descriptions`: normalized perk key → normalized description; `effetsArme`: all the weapon's column perk descriptions.
ok("C2-4b descriptions : la description d'une perk de la fixture est sous sa clé (« canon x » → « un canon x. »), améliorée partage la clé (première description gardée)", index.descriptions["canon x"] === "un canon x." && index.descriptions["trait 1a"] === "effet a.", [index.descriptions["canon x"], index.descriptions["trait 1a"]]);
ok("C2-4b effetsArme(5010) contient la description d'une perk possible de l'arme ; effetsArme(9999) = null (arme absente)", (effetsArme(index, 5010) ?? "").includes("un canon x.") && effetsArme(index, 9999) === null, [effetsArme(index, 5010)?.slice(0, 60), effetsArme(index, 9999)]);
const defsG = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defsG); ajouterArmeAmelioree(defsG);
const { db: dbG } = creerFausseDb(defsG);
const g1 = await construireIndexPerksArmes(dbG as never, [5009], { pause: sansPause });
const g2 = await construireIndexPerksArmes(dbG as never, [5009, 5010], { pause: sansPause });
ok("C2-4b complément (C2-4 bis) : les descriptions des DEUX appels sont fusionnées (g2 a « trait 1a » et « canon x »)", g2.descriptions["trait 1a"] === "effet a." && g2.descriptions["canon x"] === "un canon x." && g1.descriptions["canon x"] === undefined, [g1.descriptions, g2.descriptions["canon x"]]);

// ---------- C2-6b : index FUSIONNÉ FR+EN (noms et effets anglais des perks cherchés quand dbEn est chargée) ----------
// FR : ⚠️ AJOUT (26/12/2026, C2-6b, décision Ory 26/12/2026) - `fusionnerIndexBilingue(fr, en)` : index EN construit avec la MÊME fonction sur dbEn (cache propre C2-4 bis), puis fusionné : armes = union par colonne socket, perks = FR d'abord puis clés EN nouvelles, descriptions = union FR prioritaire. `correspondPerks`/`suggestionsPerks`/`effetsArme` INCHANGÉS, appelés sur l'index fusionné. Sans dbEn : rien ne change. / EN: ⚠️ ADDED - bilingual merged index; search functions unchanged, called on the merged index.
const defsFr = manifestArmesDeTest(); ajouterArmesReference(defsFr);
const { db: dbFr } = creerFausseDb(defsFr);
const { db: dbEn } = creerFausseDb(manifestArmesReferenceAnglais());   // mêmes hashs, perks 6501/6502/6503 → Rampage / Master of Arms / Devour
const HASHES_REF = [5101, 5102, 5103, 5104, 5105, 5106];
const indexFr = await construireIndexPerksArmes(dbFr as never, HASHES_REF, { pause: sansPause });
const indexEn = await construireIndexPerksArmes(dbEn as never, HASHES_REF, { pause: sansPause });
const fusion = fusionnerIndexBilingue(indexFr, indexEn);
ok("C2-6b SANS dbEn : l'index FR seul ne connaît PAS « rampage » (preuve que rien ne change sans dbEn)", !correspondPerks(indexFr, 5101, ["rampage"], true) && correspondPerks(indexFr, 5101, ["frenesie"], true));
ok("C2-6b fusion : la clé ANGLAISE « rampage » correspond aux armes à perk 6501 (5101…5106, dont 5103 memeColonne)", [5101, 5102, 5103, 5104, 5105, 5106].every((h) => correspondPerks(fusion, h, ["rampage"], true)));
ok("C2-6b fusion : la clé FR « frenesie » marche toujours sur l'index fusionné", correspondPerks(fusion, 5101, ["frenesie"], true) && !correspondPerks(fusion, 5101, ["rampage x"], true));
ok("C2-6b fusion : ET bilingue — « rampage » + « devour » → seul 5103 (memeColonne : 6501 en col 1, 6503 en col 2)", correspondPerks(fusion, 5103, ["rampage", "devour"], true) && !correspondPerks(fusion, 5101, ["rampage", "devour"], true));
ok("C2-6b armes = union PAR COLONNE socket : 5103 col 1 = FR d'abord puis EN nouvelles ([« frenesie », « main de maitre », « rampage », « master of arms »])", JSON.stringify(fusion.armes[5103]?.colonnes[1]) === '["frenesie","main de maitre","rampage","master of arms"]' && JSON.stringify(fusion.armes[5103]?.colonnes[2]) === '["devoration","devour"]', fusion.armes[5103]?.colonnes);
ok("C2-6b perks = FR d'abord puis clés EN nouvelles : « rampage » proposé avec le nom affiché EN « Rampage »", fusion.perks.some((p) => p.cle === "rampage" && p.nom === "Rampage") && fusion.perks.some((p) => p.cle === "frenesie" && p.nom === "Frénésie") && fusion.perks.filter((p) => p.cle === "rampage").length === 1, fusion.perks.filter((p) => ["rampage", "frenesie", "devour", "devoration"].includes(p.cle)));
ok("C2-6b suggestions : « ramp » propose « Rampage » (EN) à côté des perks FR", suggestionsPerks(fusion, "ramp").some((p) => p.cle === "rampage"));
ok("C2-6b descriptions = union FR prioritaire : « devour » a la description FR de 6503", fusion.descriptions["devour"] === "effet de devoration de reference." && fusion.descriptions["devoration"] === "effet de devoration de reference.", [fusion.descriptions["devour"], fusion.descriptions["devoration"]]);
ok("C2-6b effetsArme sur l'index fusionné : 5103 contient la description de « devour » (effet: bilingue)", (effetsArme(fusion, 5103) ?? "").includes("effet de devoration de reference."));
ok("C2-6b mémoïsation : deux appels rendent le MÊME objet (WeakMap double memo fr→en / en→fr)", fusionnerIndexBilingue(indexFr, indexEn) === fusion && fusionnerIndexBilingue(indexEn, indexFr) === fusion);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
