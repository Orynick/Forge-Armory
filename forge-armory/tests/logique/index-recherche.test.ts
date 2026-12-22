// FR : ⚠️ AJOUT (21/12/2026, C1-7, BUG-blocage-chargement) - tests de l'index de recherche réduit aux textes et de sa persistance v4 sur la fausse base. EN: ⚠️ ADDED - tests for the text-only search index and its v4 persistence on the fake database.
import * as search from "../../src/lib/manifest/search";
import { normaliserRecherche } from "../../src/lib/manifest/search";
import { creerFausseDb, manifestArmesDeTest, T_OBJET } from "./fixtures/fauxManifest";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(detail).slice(0, 700)); };
const fonctionTexte = (search as unknown as { texteRecherchableDefinition?: (def: unknown) => string }).texteRecherchableDefinition;
const texteDef = (def: unknown): string => fonctionTexte ? fonctionTexte(def) : "";

// ---------- extraction pure : valeurs, exclusions et normalisation ----------
const definition = {
  cleSecrete: "Valeur visible",
  imbrique: ["Cœur de l’Aube", "", "   ", 42, true, null, { description: "Dévoration", icon: "/common/icone.png", url: "https://example.test/objet" }],
  flavorText: "Ambiance secrète",
  tableau: [{ texte: "Perk imbriqué" }, ["Dernière chaîne"]],
};
const texteExtrait = texteDef(definition);
ok("texteRecherchableDefinition est exportée", typeof fonctionTexte === "function");
ok("chaînes imbriquées dans objets et tableaux, y compris flavorText, dans l'ordre de parcours", texteExtrait === "valeur visible\ncoeur de l'aube\ndevoration\nambiance secrete\nperk imbrique\nderniere chaine", texteExtrait);
ok("normalisation des accents, majuscules, œ et apostrophes typographiques", typeof fonctionTexte === "function" && texteExtrait.includes("coeur de l'aube") && texteExtrait.includes("devoration") && !texteExtrait.includes("Cœur") && !texteExtrait.includes("’"), texteExtrait);
ok("chemins /common et adresses http exclus", typeof fonctionTexte === "function" && !texteExtrait.includes("common") && !texteExtrait.includes("http") && !texteExtrait.includes("example.test"), texteExtrait);
ok("nombres, booléens, null, chaînes vides et noms de clés exclus", typeof fonctionTexte === "function" && !texteExtrait.includes("42") && !texteExtrait.includes("true") && !texteExtrait.includes("null") && !texteExtrait.includes("cleSecrete") && !texteExtrait.includes("description"), texteExtrait);
ok("une définition sans texte utilisable produit une chaîne vide", typeof fonctionTexte === "function" && texteDef({ nombre: 4, actif: false, rien: null, vide: "", icone: "/common/x", lien: "http://x" }) === "");

// ---------- équivalence du pré-filtre sur la fausse base ----------
const defs = manifestArmesDeTest();
(defs[T_OBJET] as Record<number, unknown>)[9901] = {
  displayProperties: { name: "Cœur de l’Aube", description: "Description accentuée Dévoration", icon: "/common/icone-9901.png" },
  flavorText: "Ambiance secrète",
  imbrique: { perks: [{ displayProperties: { name: "Perk Imbriqué", description: "Effet du perk" } }] },
  cleSecrete: 990101,
  chemin: "/common/cheminSecret.png",
  lien: "https://example.test/cheminSecret",
};
const { db } = creerFausseDb(defs);
const lignes = search.obtenirIndexTable(db as never, T_OBJET) as unknown as Array<{ id: number; json?: string; texteNormalise?: string; jsonNormalise?: string }>;
const definitionsParId = new Map(Object.entries(defs[T_OBJET]).map(([hash, def]) => {
  const id = Number(hash) > 0x7fffffff ? Number(hash) - 0x100000000 : Number(hash);
  return [id, def] as const;
}));
const ancienTexte = (id: number): string => normaliserRecherche(JSON.stringify(definitionsParId.get(id)));
const nouveauTexte = (id: number): string => lignes.find((l) => l.id === id)?.texteNormalise ?? "";
const idsAnciens = (mot: string): Set<number> => {
  const terme = normaliserRecherche(mot);
  return new Set(lignes.filter((l) => ancienTexte(l.id).includes(terme)).map((l) => l.id));
};
const idsNouveaux = (mot: string): Set<number> => {
  const terme = normaliserRecherche(mot);
  return new Set(lignes.filter((l) => nouveauTexte(l.id).includes(terme)).map((l) => l.id));
};
const memesIds = (a: Set<number>, b: Set<number>): boolean => a.size === b.size && [...a].every((id) => b.has(id));
const recherchesEquivalentes = ["Fusil d'essai", "Un autre canon", "Ambiance secrète", "Perk Imbriqué", "dévoration", "l'aube", "coeur"];
for (const mot of recherchesEquivalentes) {
  const anciens = idsAnciens(mot), nouveaux = idsNouveaux(mot);
  ok(`pré-filtre équivalent pour « ${mot} » (${anciens.size} lignes)`, memesIds(anciens, nouveaux), { anciens: [...anciens], nouveaux: [...nouveaux] });
}
for (const mot of ["cleSecrete", "cheminSecret"]) {
  const anciens = idsAnciens(mot), nouveaux = idsNouveaux(mot);
  const inclusSansGain = [...nouveaux].every((id) => anciens.has(id)) && nouveaux.size <= anciens.size;
  ok(`bruit de clé/chemin « ${mot} » : nouveau résultat inclus dans l'ancien, aucune ligne gagnée (${anciens.size} → ${nouveaux.size})`, typeof fonctionTexte === "function" && inclusSansGain && nouveaux.size < anciens.size, { anciens: [...anciens], nouveaux: [...nouveaux] });
}
ok("la construction utilise bien le nouveau champ texteNormalise", lignes.every((l) => typeof l.texteNormalise === "string") && lignes.every((l) => l.texteNormalise === nouveauTexte(l.id)), lignes.slice(0, 2));
const sommeAncienne = lignes.reduce((somme, l) => somme + ancienTexte(l.id).length, 0);
const sommeNouvelle = lignes.reduce((somme, l) => somme + (l.texteNormalise?.length ?? 0), 0);
ok(`taille réduite sur la fausse base (${sommeAncienne} → ${sommeNouvelle} caractères)`, lignes.every((l) => typeof l.texteNormalise === "string") && sommeNouvelle < sommeAncienne, { sommeAncienne, sommeNouvelle });

// ---------- mesure locale, sans assertion de performance ----------
// FR : ⚠️ AJOUT (21/12/2026, C1-7) - mesure de la construction par tranches sur la fausse base uniquement ; ce n'est pas une mesure du Manifest réel ni du Chrome d'Ory. / EN: ⚠️ ADDED - chunked construction timing on the fake DB only; not a real Manifest or Ory Chrome measurement.
const { db: dbMesure } = creerFausseDb(defs);
const debutConstructionV4 = performance.now();
await search.obtenirIndexTableParTranches(dbMesure as never, T_OBJET);
const dureeConstructionV4Ms = performance.now() - debutConstructionV4;
console.log(`Mesure fausse base — construction v4 par tranches : ${dureeConstructionV4Ms.toFixed(1)} ms`);

// ---------- persistance v4 et nettoyage, avec double IndexedDB injecté ----------
interface FausseIdb {
  valeurs: Map<string, unknown>;
  autresMagasins: Map<string, unknown>;
  put: (magasin: string, valeur: unknown, cle: string) => Promise<unknown>;
  get: (magasin: string, cle: string) => Promise<unknown>;
  getAllKeys: (magasin: string) => Promise<string[]>;
  delete: (magasin: string, cle: string) => Promise<void>;
  ecritures: string[];
  suppressions: string[];
  faireEchouerPut?: boolean;
}
const fausseIdb = (): FausseIdb => {
  const f: FausseIdb = {
    valeurs: new Map<string, unknown>([
      ["search_v3_ancienne_fr_V1", [{ id: 1, jsonNormalise: "ancien" }]],
      ["search_sans_version", "ancien"],
      ["search_v4_deja_present_fr_V1", [{ id: 2, texteNormalise: "déjà" }]],
      ["perkSource_fr_V1", "index inverse à conserver"],
      ["autre_cle", "à conserver"],
    ]),
    autresMagasins: new Map<string, unknown>([["search_v3_autre_magasin", "ne pas toucher"]]),
    ecritures: [], suppressions: [],
    put: async (magasin, valeur, cle) => {
      if (f.faireEchouerPut) throw new Error("quota de test");
      f.ecritures.push(`${magasin}:${cle}`);
      if (magasin === "searchIndex") f.valeurs.set(cle, valeur); else f.autresMagasins.set(cle, valeur);
      return cle;
    },
    get: async (magasin, cle) => magasin === "searchIndex" ? f.valeurs.get(cle) : f.autresMagasins.get(cle),
    getAllKeys: async (magasin) => magasin === "searchIndex" ? [...f.valeurs.keys()] : [...f.autresMagasins.keys()],
    delete: async (magasin, cle) => { f.suppressions.push(`${magasin}:${cle}`); if (magasin === "searchIndex") f.valeurs.delete(cle); else f.autresMagasins.delete(cle); },
  };
  return f;
};
const deps = (f: FausseIdb) => ({ ouvrirDB: async () => f }) as never;
const cleV4 = `search_v4_${T_OBJET}_fr_V2`;
let erreurIndexation: unknown = null;
const idb = fausseIdb();
const { db: dbPersistance, requetes: requetesPersistance } = creerFausseDb(defs);
try {
  await (search.indexerManifest as unknown as (...args: unknown[]) => Promise<void>)(dbPersistance, "fr", "V2", [T_OBJET], undefined, undefined, deps(idb));
} catch (e) { erreurIndexation = e; }
ok("indexation v4 exécutée avec le double IndexedDB", erreurIndexation === null, String(erreurIndexation));
const valeurV4 = idb.valeurs.get(cleV4) as Array<Record<string, unknown>> | undefined;
ok("clé search_v4_ écrite avec uniquement id + texteNormalise", Array.isArray(valeurV4) && valeurV4.length > 0 && valeurV4.every((l) => typeof l.id === "number" && typeof l.texteNormalise === "string" && !("json" in l) && !("jsonNormalise" in l)), valeurV4?.slice(0, 1));
ok("anciennes clés search_v3_ et search_ sans v4 supprimées après écriture", !idb.valeurs.has("search_v3_ancienne_fr_V1") && !idb.valeurs.has("search_sans_version") && idb.suppressions.some((c) => c.includes("search_v3_ancienne_fr_V1")), [...idb.valeurs.keys()]);
ok("clés search_v4_ et perkSource_… conservées, autres magasins intacts", erreurIndexation === null && idb.valeurs.has("search_v4_deja_present_fr_V1") && idb.valeurs.get("perkSource_fr_V1") === "index inverse à conserver" && idb.valeurs.get("autre_cle") === "à conserver" && idb.autresMagasins.get("search_v3_autre_magasin") === "ne pas toucher", { valeurs: [...idb.valeurs.keys()], autres: [...idb.autresMagasins.keys()] });
const nombreEcritures = idb.ecritures.length;
const { db: dbSecondeLecture, requetes: requetesSecondeLecture } = creerFausseDb(defs);
let erreurSecondeLecture: unknown = null;
try {
  await (search.indexerManifest as unknown as (...args: unknown[]) => Promise<void>)(dbSecondeLecture, "fr", "V2", [T_OBJET], undefined, undefined, deps(idb));
} catch (e) { erreurSecondeLecture = e; }
ok("seconde lecture v4 : aucune reconstruction SQL ni nouvelle écriture", erreurSecondeLecture === null && requetesSecondeLecture.length === 0 && idb.ecritures.length === nombreEcritures, { erreurSecondeLecture: String(erreurSecondeLecture), requetesSecondeLecture, ecritures: idb.ecritures.length, nombreEcritures });
ok("première construction bien réalisée sur la fausse base", requetesPersistance.some((r) => r.includes("SELECT id, json")), requetesPersistance);

// ---------- échec d'écriture : ne pas supprimer l'ancien cache ----------
const idbEchec = fausseIdb();
idbEchec.faireEchouerPut = true;
let erreurEchec: unknown = null;
try {
  await (search.indexerManifest as unknown as (...args: unknown[]) => Promise<void>)((creerFausseDb(defs).db), "fr", "V3", [T_OBJET], undefined, undefined, deps(idbEchec));
} catch (e) { erreurEchec = e; }
ok("échec d'écriture v4 : ancien index conservé et aucune suppression", erreurEchec === null && idbEchec.valeurs.has("search_v3_ancienne_fr_V1") && idbEchec.valeurs.has("search_sans_version") && idbEchec.suppressions.length === 0, { erreurEchec: String(erreurEchec), suppressions: idbEchec.suppressions });

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
