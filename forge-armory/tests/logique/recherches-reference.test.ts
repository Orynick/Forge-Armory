// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-0) - instantanés des recherches actuelles. Après C2-0, REGENERER_INSTANTANES=1 est INTERDIT sauf décision d'Ory consignée au DEVLOG ; sans cette variable, un instantané manquant fait échouer la suite. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-0) - snapshots of current searches. After C2-0, REGENERER_INSTANTANES=1 is FORBIDDEN unless Ory's decision is recorded in DEVLOG; without it, a missing snapshot fails the suite.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { construireCatalogueArmes, filtrerArmes, valeursDistinctes, FILTRES_ARMES_PAR_DEFAUT, type ArmeCatalogue, type FiltresArmes } from "../../src/lib/manifest/catalogueArmes";
import { construireCatalogueArmures, filtrerArmures, FILTRES_ARMURES_PAR_DEFAUT, type ArmureCatalogue } from "../../src/lib/manifest/catalogueArmures";
import { construireIndexPerksArmes, correspondPerks, effetsArme, fusionnerIndexBilingue, type IndexPerksArmes } from "../../src/lib/manifest/indexPerksArmes";
import { filtrerArmesExplorateur, REGLAGES_ARMES_PAR_DEFAUT, type ArmeExplorable, type ContexteArmes, type ReglagesArmes } from "../../src/lib/forge/explorateurArmes";
import { filtrerArmuresExplorateur, REGLAGES_ARMURES_PAR_DEFAUT, type ArmureExplorable, type ContexteArmures, type ReglagesArmures } from "../../src/lib/forge/explorateurArmures";   // ⚠️ AJOUT (26/12/2026, C2-5a) : seconde passe R15. / EN: R15 second pass.
import { texteEffetsArmure } from "../../src/lib/manifest/catalogueArmures";   // ⚠️ AJOUT (26/12/2026, C2-5a, décision 2). / EN: effect text.
import { obtenirAntiChampion } from "../../src/lib/manifest/doctrine";
import { obtenirDefinition } from "../../src/lib/manifest/download";
import type { DestinyItemDefinition } from "../../src/types/manifest";
import { rechercherBilingue } from "../../src/lib/manifest/search";
import { classerObtention } from "../../src/lib/bungie/collections";
import { normaliser } from "../../src/lib/manifest/search";
import { jointureSource } from "../../src/data/sourceObjet";
import { matchesSourceFilter } from "../../src/data/sourceFilter";
import { livresDeSection, rechercherPages } from "../../src/lib/legendarium/modele";
import { filtrerSceaux, type Sceau } from "../../src/lib/bungie/sceaux";
import { ajouterArmesReference, ajouterCatalogueArmures, creerFausseDb, manifestArmesDeTest, manifestArmesReferenceAnglais } from "./fixtures/fauxManifest";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 900)); };
const CHEMIN = "tests/logique/instantanes/recherches-reference.json";
const REGENERER = process.env.REGENERER_INSTANTANES === "1";
if (!REGENERER && !existsSync(CHEMIN)) {
  console.error(`❌ Instantané absent : ${CHEMIN}. Sa recréation silencieuse est interdite.`);
  process.exit(1);
}

interface ResultatReference { id: number | string; nom: string; groupe?: string }
interface Reference { id: string; ou: string; entree: unknown; resultats: ResultatReference[]; ecartes: number; ecartesParGroupe?: Record<string, number> }
const simples = (liste: Array<{ hash: number; nom: string }>): ResultatReference[] => liste.map((x) => ({ id: x.hash, nom: x.nom }));
const sansPause = async () => {};

const defsFr = ajouterArmesReference(manifestArmesDeTest());
const { db: dbFr } = creerFausseDb(defsFr);
const { db: dbEn } = creerFausseDb(manifestArmesReferenceAnglais());
const armes = await construireCatalogueArmes(dbFr, { pause: sansPause });
const indexPerks = await construireIndexPerksArmes(dbFr, armes.map((a) => a.hash), { pause: sansPause });
const obtenusArmes = new Map<number, boolean>([[9001, true], [9002, false], [9201, true], [9202, true], [9203, false], [9204, false], [9205, true]]);
const etatArme = (a: ArmeCatalogue) => classerObtention(a.collectibleHash, obtenusArmes);
const references: Reference[] = [];
const ajouterArmes = (id: string, ou: string, filtres: FiltresArmes, index: IndexPerksArmes | null = null, precision?: unknown) => {
  const resultats = filtrerArmes(armes, filtres, etatArme, index);
  references.push({ id, ou, entree: { filtres, ...(precision ? { precision } : {}) }, resultats: simples(resultats), ecartes: armes.length - resultats.length });
};
const F = (o: Partial<FiltresArmes>): FiltresArmes => ({ ...FILTRES_ARMES_PAR_DEFAUT, ...o });

ajouterArmes("R1", "Collection › Armes", F({ texte: "fusil" }));
ajouterArmes("R2", "Collection › Armes", F({ texte: "fusil pompe" }));
ajouterArmes("R3", "Collection › Armes", F({ texte: "Fusil jumeau de référence" }));
ajouterArmes("R4", "Collection › Armes", F({ element: "solaire" }));
ajouterArmes("R5", "Collection › Armes", F({ type: "Fusil à pompe", rarete: "Légendaire" }));
ajouterArmes("R6", "Collection › Armes", F({ perks: ["frénésie"] }), indexPerks, "index des perks possibles de toutes les armes du catalogue");
ajouterArmes("R7", "Collection › Armes", F({ perks: ["frénésie", "main de maître"], perksColonnesDifferentes: true }), indexPerks, "index des perks possibles de toutes les armes du catalogue");
ajouterArmes("R8", "Collection › Armes", F({ obtention: "obtenues" }), null, { obtenus: Object.fromEntries(obtenusArmes) });
const premierArchétype = valeursDistinctes(armes, "armature")[0];
ajouterArmes("R9", "Collection › Armes", F({ armature: premierArchétype }), null, "premier archétype de valeursDistinctes(armes, 'armature')");
ajouterArmes("R10", "Collection › Armes", F({ source: "hors" }));

const defsArmures = ajouterCatalogueArmures(manifestArmesDeTest());
const { db: dbArmures } = creerFausseDb(defsArmures);
const armures = await construireCatalogueArmures(dbArmures, { pause: sansPause });
const obtenusArmures = new Map<number, boolean>([[9101, true], [9102, false], [9103, true], [9104, true]]);
const etatArmure = (a: ArmureCatalogue) => classerObtention(a.collectibleHash, obtenusArmures);
const filtresR15 = { ...FILTRES_ARMURES_PAR_DEFAUT, texte: "ensemble de bastion" };
const resultatsR15 = filtrerArmures(armures, filtresR15, etatArmure);
references.push({ id: "R15", ou: "Collection › Armures", entree: { filtres: filtresR15 }, resultats: simples(resultatsR15), ecartes: armures.length - resultatsR15.length });

const rechercheManifest = (id: string, mot: string, baseAnglaise: typeof dbEn | null) => {
  const trouves = rechercherBilingue(dbFr, baseAnglaise, mot, "plein_texte", undefined, "arme", true).filter((r) => !r.masque);
  references.push({ id, ou: "Recherche dans le Manifest › Armes", entree: { motCle: mot, mode: "plein_texte", tables: undefined, categorie: "arme", avecMasques: true, baseAnglaise: baseAnglaise ? "EN" : null }, resultats: trouves.map((r) => ({ id: r.hash, nom: r.nom })), ecartes: armes.length - trouves.length });
};
rechercheManifest("R17", "dévoration", null);
rechercheManifest("R18", "devour", dbEn);

const brutR19 = rechercherBilingue(dbFr, null, "référence", "plein_texte", undefined, "arme", true).filter((r) => !r.masque);
const resultatsR19 = brutR19.filter((r) => matchesSourceFilter(jointureSource(dbFr, r.hash), "raid"));
references.push({ id: "R19", ou: "Recherche dans le Manifest › menu Source", entree: { motCle: "référence", mode: "plein_texte", tables: undefined, categorie: "arme", avecMasques: true, filtreSource: "raid", application: "resultats.filter(r => matchesSourceFilter(jointureSource(dbFr, r.hash), filtreSource))" }, resultats: resultatsR19.map((r) => ({ id: r.hash, nom: r.nom })), ecartes: brutR19.length - resultatsR19.length });

const donneesLore = JSON.parse(readFileSync("test-fixtures/manifest-mock.json", "utf8"));
const dbLore = {
  prepare(sql: string) {
    const table = sql.match(/FROM (\w+)/)![1];
    const parId = sql.includes("WHERE id");
    const lignes = Object.entries(donneesLore[table]?.fr ?? {}).map(([id, def]) => ({ id: Number(id), def }));
    let idCherche: number | null = null;
    let i = -1;
    return {
      bind(params: number[]) { idCherche = params[0]; },
      step() {
        if (parId) {
          if (i === -1 && lignes.some((l) => l.id === idCherche)) { i = 0; return true; }
          return false;
        }
        i++;
        return i < lignes.length;
      },
      getAsObject() {
        const ligne = parId ? lignes.find((l) => l.id === idCherche)! : lignes[i];
        return { id: ligne.id, json: JSON.stringify(ligne.def) };
      },
      free() {},
    };
  },
} as never;
const livresLore = { legendes: livresDeSection(dbLore, "legendes"), objets: livresDeSection(dbLore, "objets"), cosmetiques: livresDeSection(dbLore, "cosmetiques") };
const REQUETE_R20 = '+"mini-histoire titan" -quatrième';
const pagesR20 = rechercherPages(livresLore, REQUETE_R20);
const toutesPagesLore = Object.values(livresLore).flatMap((livres) => livres.flatMap((livre) => livre.pages));
const resultatsPagesR20: ResultatReference[] = pagesR20.map((r) => ({ id: r.page.id, nom: r.page.titre, groupe: "legendarium" }));
const triomphe = (hash: number, nom: string, description: string): Sceau["triomphes"][number] => ({ hash, nom, description, accompli: false, objectifs: [] });
const sceauxTest: Sceau[] = [
  { hash: 8101, nom: "Sceau Titan I", triomphes: [triomphe(6101, "Première pièce", "Mini-histoire Titan, première pièce (casque)."), triomphe(6102, "Deuxième pièce", "Mini-histoire Titan, deuxième pièce (gants).")] },
  { hash: 8102, nom: "Sceau Titan II", triomphes: [triomphe(6103, "Troisième pièce", "Mini-histoire Titan, troisième pièce (torse)."), triomphe(6104, "Quatrième pièce", "Mini-histoire Titan, quatrième pièce (jambes).")] },
  { hash: 8103, nom: "Autre sceau", triomphes: [triomphe(6105, "Spectre", "Lore du Spectre, affiché quand il existe.")] },
];
const sceauxR20 = filtrerSceaux(sceauxTest, REQUETE_R20);
const resultatsTriomphesR20: ResultatReference[] = sceauxR20.flatMap((s) => s.triomphes.map((t) => ({ id: t.hash, nom: t.nom, groupe: "accomplissements" })));
const nbTriomphesTest = sceauxTest.flatMap((s) => s.triomphes).length;
const ecartesPagesR20 = toutesPagesLore.length - pagesR20.length;
const ecartesTriomphesR20 = nbTriomphesTest - resultatsTriomphesR20.length;
references.push({ id: "R20", ou: "Legendarium et Accomplissements", entree: { requete: REQUETE_R20, respecterCasse: false }, resultats: [...resultatsPagesR20, ...resultatsTriomphesR20], ecartes: ecartesPagesR20 + ecartesTriomphesR20, ecartesParGroupe: { legendarium: ecartesPagesR20, accomplissements: ecartesTriomphesR20 } });

for (const reference of references) {
  ok(`${reference.id} : au moins deux résultats (${reference.resultats.length})`, reference.resultats.length >= 2, reference.resultats);
  ok(`${reference.id} : au moins un objet écarté (${reference.ecartes})`, reference.ecartes >= 1, reference.ecartes);
}
ok("R20 : chaque canal rend au moins deux résultats et en écarte au moins un", resultatsPagesR20.length >= 2 && ecartesPagesR20 >= 1 && resultatsTriomphesR20.length >= 2 && ecartesTriomphesR20 >= 1, { pages: resultatsPagesR20.length, ecartesPagesR20, triomphes: resultatsTriomphesR20.length, ecartesTriomphesR20 });
const memesHashes = (a: Record<string, Record<number, unknown>>, b: Record<string, Record<number, unknown>>) => JSON.stringify(Object.keys(a).sort()) === JSON.stringify(Object.keys(b).sort()) && Object.keys(a).every((table) => JSON.stringify(Object.keys(a[table]).sort()) === JSON.stringify(Object.keys(b[table] ?? {}).sort()));
ok("R18 : les bases FR et EN ont exactement les mêmes tables et les mêmes hashs", memesHashes(defsFr, manifestArmesReferenceAnglais()));

// ---------- C2-4b : seconde passe R1 à R10 avec le NOUVEAU moteur (filtrerArmesExplorateur), contexte Collection identique à l'écran ----------
// FR : ⚠️ AJOUT (25/12/2026, C2-4b) - rejoue R1–R10 avec `filtrerArmesExplorateur` ; ids, ordre et nombre d'écartés doivent être ceux de l'instantané (via `references`, déjà vérifié contre l'instantané ci-dessus). Différences acceptées : (b) un mot trouve une arme par le nom d'une perk, (c) nom anglais. / EN: ⚠️ ADDED - replays R1–R10 with the new engine; ids, order and count must match the snapshot; accepted differences: (b) perk name, (c) English name.
const nomsEnParHash = new Map<number, string>();
for (const a of armes) {
  const nomEn = obtenirDefinition<DestinyItemDefinition>(dbEn, "DestinyInventoryItemDefinition", a.hash)?.displayProperties?.name;
  if (nomEn) nomsEnParHash.set(a.hash, nomEn);
}
const armesExplorablesRef: ArmeExplorable[] = armes.map((a) => ({
  cle: String(a.hash), hash: a.hash, nom: a.nom, nomAnglais: nomsEnParHash.get(a.hash), type: a.type, slot: a.slot,
  rarete: a.rarete, element: a.element, archetype: a.armature, obtention: etatArme(a), dansCollections: !!a.collectibleHash,
}));
const contexteRef: ContexteArmes = {
  perksDe: (a) => { const e = indexPerks.armes[a.hash]; return e ? new Set(Object.values(e.colonnes).flat()) : new Set<string>(); },
  correspondPerks: (a, cles, cd) => correspondPerks(indexPerks, a.hash, [...cles], cd),
  effetsDe: (a) => effetsArme(indexPerks, a.hash),
  sourceCorrespond: (a, v) => matchesSourceFilter(jointureSource(dbFr, a.hash), v),
  antiChampionDe: (a) => obtenirAntiChampion(dbFr, a.hash),
};
const R = (p: Partial<ReglagesArmes>): ReglagesArmes => ({ ...REGLAGES_ARMES_PAR_DEFAUT, ...p });
const secondesPasse: Array<[string, string, ReglagesArmes]> = [
  ["R1", "fusil", R({})],
  ["R2", "fusil pompe", R({})],
  ["R3", "Fusil jumeau de référence", R({})],
  ["R4", "élément:Solaire", R({})],
  ["R5", 'type:"Fusil à pompe"', R({ rarete: "Légendaire" })],
  ["R6", "perk:frénésie", R({})],
  ["R7", 'perk:frénésie perk:"main de maître"', R({ colonnesDifferentes: true })],
  ["R8", "", R({ obtention: "obtenues" })],
  ["R9", "", R({ archetype: premierArchétype })],
  ["R10", "", R({ definitions: "hors" })],
];
for (const [id, texte, reg] of secondesPasse) {
  const ancien = references.find((r) => r.id === id)!;
  const nouveau = filtrerArmesExplorateur(armesExplorablesRef, texte, reg, contexteRef);
  const idsNouveau = nouveau.map((a) => a.hash);
  const idsAncien = ancien.resultats.map((r) => Number(r.id));
  const ajoutes = idsNouveau.filter((h) => !idsAncien.includes(h));
  const retires = idsAncien.filter((h) => !idsNouveau.includes(h));
  const memeOrdre = JSON.stringify(idsNouveau) === JSON.stringify(idsAncien);
  // justification des ajouts : (b) un mot du texte est dans un nom de perk de l'arme, ou (c) dans son nom anglais
  const mots = normaliser(texte).split(/\s+/).filter(Boolean).map((m) => m.replace(/^(perk|element|type|source|effet):/, "")).filter(Boolean);
  const justifie = ajoutes.every((h) => {
    const a = armesExplorablesRef.find((x) => x.hash === h)!;
    const perks = contexteRef.perksDe(a) ?? new Set<string>();
    return mots.some((m) => [...perks].some((p) => p.includes(m))) || (a.nomAnglais ? mots.some((m) => normaliser(a.nomAnglais).includes(m)) : false);
  });
  ok(`${id} seconde passe (nouveau moteur) : mêmes ids et ordre que l'instantané, mêmes écartés${ajoutes.length || retires.length ? ` (ajouts: ${ajoutes}, retirés: ${retires})` : ""}`, memeOrdre && armes.length - idsNouveau.length === ancien.ecartes && justifie, { idsNouveau, idsAncien, ajoutes, retires, ecartesNouveau: armes.length - idsNouveau.length, ecartesAncien: ancien.ecartes });
}

// ---------- C2-5a : seconde passe R15 avec le NOUVEAU moteur des armures (filtrerArmuresExplorateur), contexte Collection identique à l'écran ----------
// FR : ⚠️ AJOUT (26/12/2026, C2-5a) - rejoue R15 (texte « ensemble de bastion », réglages par défaut Collection) avec `filtrerArmuresExplorateur` ; ids, ordre et nombre d'écartés doivent être ceux de l'instantané. Toute différence bloque. / EN: ⚠️ ADDED - replays R15; ids, order and count must match the snapshot. Any difference blocks.
{
  const armuresExplorablesRef: ArmureExplorable[] = armures.map((a) => ({
    cle: String(a.hash), hash: a.hash, nom: a.nom, ensemble: a.ensemble, classe: a.classe, slot: a.slot,
    rarete: a.rarete, exotique: a.estExotique, obtention: etatArmure(a), dansCollections: !!a.collectibleHash,
  }));
  const contexteArmuresRef: ContexteArmures = { effetsDe: (a) => texteEffetsArmure(dbArmures, a.hash) };
  const r15 = references.find((x) => x.id === "R15")!;
  const idsAncien = r15.resultats.map((x) => x.id);
  const nouveau = filtrerArmuresExplorateur(armuresExplorablesRef, "ensemble de bastion", REGLAGES_ARMURES_PAR_DEFAUT, contexteArmuresRef);
  const idsNouveau = nouveau.map((a) => a.hash);
  const memeOrdre = JSON.stringify(idsNouveau) === JSON.stringify(idsAncien);
  ok("R15 seconde passe (nouveau moteur armures) : mêmes ids et ordre que l'instantané, mêmes écartés", memeOrdre && armures.length - idsNouveau.length === r15.ecartes, { idsNouveau, idsAncien, ecartesNouveau: armures.length - idsNouveau.length, ecartesAncien: r15.ecartes });
}

// ---------- C2-6b : garde-fou — seconde passe « devour »/« rampage » avec l'INDEX FUSIONNÉ FR+EN (instantanés inchangés : hors de `references`) ----------
// FR : ⚠️ AJOUT (26/12/2026, C2-6b) - l'index EN est construit avec la MÊME fonction sur dbEn, puis fusionné ; les recherches anglaises des perks passent par l'index fusionné. Sans dbEn : rien ne change (dernier contrôle). / EN: ⚠️ ADDED - EN index built with the same function on dbEn, then merged; English perk searches run on the merged index; snapshot untouched.
{
  const indexEn = await construireIndexPerksArmes(dbEn, armes.map((a) => a.hash), { pause: sansPause });
  const indexFusionne = fusionnerIndexBilingue(indexPerks, indexEn);
  const contexteFusion: ContexteArmes = {
    perksDe: (a) => { const e = indexFusionne.armes[a.hash]; return e ? new Set(Object.values(e.colonnes).flat()) : new Set<string>(); },
    correspondPerks: (a, cles, cd) => correspondPerks(indexFusionne, a.hash, [...cles], cd),
    effetsDe: (a) => effetsArme(indexFusionne, a.hash),
    sourceCorrespond: contexteRef.sourceCorrespond,
    antiChampionDe: contexteRef.antiChampionDe,
  };
  const idsFusion = (texte: string) => filtrerArmesExplorateur(armesExplorablesRef, texte, R({}), contexteFusion).map((a) => a.hash);
  const idsFrSeul = (texte: string) => filtrerArmesExplorateur(armesExplorablesRef, texte, R({}), contexteRef).map((a) => a.hash);
  ok("C2-6b garde-fou : mot libre « devour » sur l'index fusionné → [5103] seul", JSON.stringify(idsFusion("devour")) === "[5103]", idsFusion("devour"));
  ok("C2-6b garde-fou : mot libre « rampage » sur l'index fusionné → {5101,5102,5103,5104,5106} (5105 hors Collections, écartée par défaut)", JSON.stringify([...idsFusion("rampage")].sort((a, b) => a - b)) === "[5101,5102,5103,5104,5106]", idsFusion("rampage"));
  ok("C2-6b garde-fou : SANS dbEn (index FR seul), « devour » et « rampage » ne trouvent RIEN (rien ne change sans dbEn)", idsFrSeul("devour").length === 0 && idsFrSeul("rampage").length === 0, [idsFrSeul("devour"), idsFrSeul("rampage")]);
}

// ---------- C2-6c2 : garde-fou R17–R19 — moteur et contexte de la Collection › Armes du BLOC COMPACT « Trouver un objet » ----------
// FR : ⚠️ AJOUT (27/12/2026, C2-6c2, spec §2.7 case 24) - rejoue R17–R19 avec le moteur du bloc compact : `filtrerArmesExplorateur` + contexte identique à `useExplorationCollectionArmes` (réglages par défaut du bloc : « Définitions » = Collections du jeu, « Perks » = tirées). Instantanés inchangés (hors de `references`). R17/R18 : résultats écrits en attendu EXPLICITE ; chaque arme qui entre ou sort a sa raison : trouvée par le nom d'une perk (C2-6b), ou description propre de l'arme plus lue (différence (d)). R19 : mêmes armes que l'instantané (ids seuls), entrée traduite dans la nouvelle syntaxe (`source:raid`). Toute autre différence bloque. / EN: ⚠️ ADDED - replays R17–R19 with the compact block's engine and the Collection › Weapons context; snapshots untouched; R17/R18 explicit expected results with per-weapon reasons; R19 same weapon ids.
{
  const contexteCompact = (index: IndexPerksArmes): ContexteArmes => ({
    perksDe: (a) => { const e = index.armes[a.hash]; return e ? new Set(Object.values(e.colonnes).flat()) : new Set<string>(); },
    correspondPerks: (a, cles, cd) => correspondPerks(index, a.hash, [...cles], cd),
    effetsDe: (a) => effetsArme(index, a.hash),
    sourceCorrespond: contexteRef.sourceCorrespond,
    antiChampionDe: contexteRef.antiChampionDe,
  });
  const idsCompact = (texte: string, index: IndexPerksArmes) => filtrerArmesExplorateur(armesExplorablesRef, texte, REGLAGES_ARMES_PAR_DEFAUT, contexteCompact(index)).map((a) => a.hash);
  const indexEnC2c2 = await construireIndexPerksArmes(dbEn, armes.map((a) => a.hash), { pause: sansPause });
  const indexFusionne = fusionnerIndexBilingue(indexPerks, indexEnC2c2);
  const descriptionDe = (hash: number, base: typeof dbFr) => normaliser(obtenirDefinition<DestinyItemDefinition>(base, "DestinyInventoryItemDefinition", hash)?.displayProperties?.description ?? "");
  const r17 = references.find((x) => x.id === "R17")!;
  const r18 = references.find((x) => x.id === "R18")!;
  const r19 = references.find((x) => x.id === "R19")!;
  const idsAncien = (r: Reference) => r.resultats.map((x) => Number(x.id));

  const resR17 = idsCompact("dévoration", indexPerks);
  const ajoutesR17 = resR17.filter((h) => !idsAncien(r17).includes(h));
  const retiresR17 = idsAncien(r17).filter((h) => !resR17.includes(h));
  // raisons acceptées : entrante = le mot est dans un nom de perk de l'arme (C2-6b) ; sortante = la description PROPRE de l'arme contenait le mot (différence (d)), ou l'arme est hors Collections (défaut « Définitions » du bloc)
  const justifieR17 = ajoutesR17.every((h) => { const a = armesExplorablesRef.find((x) => x.hash === h)!; const perks = contexteCompact(indexPerks).perksDe(a) ?? new Set<string>(); return [...perks].some((p) => p.includes(normaliser("dévoration"))); })
    && retiresR17.every((h) => descriptionDe(h, dbFr).includes(normaliser("dévoration")) || !armesExplorablesRef.find((x) => x.hash === h)!.dansCollections);
  ok("C2-6c2 R17 « dévoration » (bloc compact, index FR) → [5103] seul ; 5103 entre par le nom de la perk 6503 (C2-6b) ; 5101/5102/5104/5106 sortent (description propre plus lue, différence (d)) ; 5105 idem + hors Collections", JSON.stringify(resR17) === "[5103]" && justifieR17, { resR17, ajoutesR17, retiresR17 });

  const resR18 = idsCompact("devour", indexFusionne);
  const ajoutesR18 = resR18.filter((h) => !idsAncien(r18).includes(h));
  const retiresR18 = idsAncien(r18).filter((h) => !resR18.includes(h));
  const justifieR18 = ajoutesR18.every((h) => { const a = armesExplorablesRef.find((x) => x.hash === h)!; const perks = contexteCompact(indexFusionne).perksDe(a) ?? new Set<string>(); return [...perks].some((p) => p.includes(normaliser("devour"))); })
    && retiresR18.every((h) => descriptionDe(h, dbEn).includes(normaliser("devour")) || !armesExplorablesRef.find((x) => x.hash === h)!.dansCollections);
  ok("C2-6c2 R18 « devour » (bloc compact, index fusionné FR+EN) → [5103] seul ; 5103 entre par le nom anglais de la perk 6503 « Devour » (C2-6b) ; les autres sortent (description propre EN plus lue, différence (d))", JSON.stringify(resR18) === "[5103]" && justifieR18, { resR18, ajoutesR18, retiresR18 });

  // R19 : entrée de l'instantané traduite dans la nouvelle syntaxe (source en étiquette `source:`), mêmes armes que l'instantané (ids seuls)
  const resR19 = idsCompact("référence source:raid", indexPerks);
  ok("C2-6c2 R19 « référence source:raid » (bloc compact) → mêmes ids d'armes que l'instantané [5101, 5102]", JSON.stringify([...resR19].sort((a, b) => a - b)) === JSON.stringify([...idsAncien(r19)].sort((a, b) => a - b)), { resR19, idsAncienR19: idsAncien(r19) });
}

if (REGENERER) {
  const structureValide = references.every((r) => r.resultats.length >= 2 && r.ecartes >= 1) && resultatsPagesR20.length >= 2 && ecartesPagesR20 >= 1 && resultatsTriomphesR20.length >= 2 && ecartesTriomphesR20 >= 1;
  if (structureValide) writeFileSync(CHEMIN, `${JSON.stringify({ references }, null, 2)}\n`);
  ok("instantané logique généré une fois sur le code actuel", structureValide, CHEMIN);
} else {
  const instantane = JSON.parse(readFileSync(CHEMIN, "utf8")) as { references: Reference[] };
  for (const reference of references) {
    const attendu = instantane.references.find((r) => r.id === reference.id);
    ok(`${reference.id} : résultat et ordre identiques à l'instantané`, JSON.stringify(reference) === JSON.stringify(attendu), { obtenu: reference, attendu });
  }
  ok("instantané logique : exactement les mêmes références, sans ajout ni retrait", instantane.references.length === references.length && instantane.references.every((r, i) => r.id === references[i]?.id), instantane.references.map((r) => r.id));
}

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
