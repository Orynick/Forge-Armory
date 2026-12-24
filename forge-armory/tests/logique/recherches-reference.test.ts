// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-0) - instantanés des recherches actuelles. Après C2-0, REGENERER_INSTANTANES=1 est INTERDIT sauf décision d'Ory consignée au DEVLOG ; sans cette variable, un instantané manquant fait échouer la suite. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-0) - snapshots of current searches. After C2-0, REGENERER_INSTANTANES=1 is FORBIDDEN unless Ory's decision is recorded in DEVLOG; without it, a missing snapshot fails the suite.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { construireCatalogueArmes, filtrerArmes, valeursDistinctes, FILTRES_ARMES_PAR_DEFAUT, type ArmeCatalogue, type FiltresArmes } from "../../src/lib/manifest/catalogueArmes";
import { construireCatalogueArmures, filtrerArmures, FILTRES_ARMURES_PAR_DEFAUT, type ArmureCatalogue } from "../../src/lib/manifest/catalogueArmures";
import { construireIndexPerksArmes, type IndexPerksArmes } from "../../src/lib/manifest/indexPerksArmes";
import { rechercherBilingue } from "../../src/lib/manifest/search";
import { classerObtention } from "../../src/lib/bungie/collections";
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
