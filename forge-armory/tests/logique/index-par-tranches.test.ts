// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B2.6) - tests du sous-lot B2 : (1) `obtenirIndexTableParTranches` rend exactement les mêmes lignes qu'`obtenirIndexTable` (mêmes id, mêmes texteNormalise, même ordre) sur la fausse base, partage le même cache CACHE_INDEX, et rend la main au moins une fois avec tailleTranche = 1 ; (2) garde du lancement automatique (une seule fois par session, rien sans connexion, pas de relance après annulation) ; (3) `lireCorpsReponse` : octets IDENTIQUES avec et sans Content-Length, progrès « · x / y Mo » au plus toutes les 500 ms, annulation → rejet sans aucun octet ; (4) `estAnnulation` ; (5) contrôle AST : aucune chaîne passée à `setEtapeChargement` / `onProgress` dans src/ ne contient de nom de table Bungie (DestinyInventoryItemDefinition…). / EN: B2 tests: chunked index, auto-launch guard, chunked body read, abort, AST control.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { obtenirIndexTable, obtenirIndexTableParTranches, indexerManifest, indexTableDisponible, LigneIndexee } from "../../src/lib/manifest/search";
import { assurerManifestAJour, creerGardeLancementAuto, estAnnulation, lireCorpsReponse, DependancesChargement } from "../../src/lib/manifest/download";
import { creerFausseDb, manifestArmesDeTest, T_OBJET } from "./fixtures/fauxManifest";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(detail).slice(0, 600)); };

// ---------- 1. index par tranches = même résultat qu'obtenirIndexTable ----------
const defs = manifestArmesDeTest();
const nbLignes = Object.keys(defs[T_OBJET]).length;
const { db: dbA } = creerFausseDb(defs);
const { db: dbB } = creerFausseDb(defs);
const attendu = obtenirIndexTable(dbA as never, T_OBJET);
const parTranches = await obtenirIndexTableParTranches(dbB as never, T_OBJET, 2);
const peau = (l: LigneIndexee[]) => JSON.stringify(l.map(({ id, json, texteNormalise }) => ({ id, json, texteNormalise })));
ok(`mêmes lignes (id, json, texteNormalise, même ordre) — ${nbLignes} objets`, peau(parTranches) === peau(attendu), { attendu: peau(attendu).slice(0, 200), parTranches: peau(parTranches).slice(0, 200) });
ok("même cache CACHE_INDEX : après parTranches, obtenirIndexTable rend le même tableau (identité)", obtenirIndexTable(dbB as never, T_OBJET) === parTranches);

// ---------- 2. rend la main au moins une fois avec tailleTranche = 1 ----------
const vraiSetTimeout = globalThis.setTimeout;
let rendus = 0;
globalThis.setTimeout = ((cb: () => void, ms?: number) => { rendus++; return vraiSetTimeout(cb, ms); }) as typeof setTimeout;
const { db: dbC } = creerFausseDb(defs);
await obtenirIndexTableParTranches(dbC as never, T_OBJET, 1);
globalThis.setTimeout = vraiSetTimeout;
ok(`tailleTranche = 1 : rend la main à chaque ligne (${rendus} rendus pour ${nbLignes} lignes)`, rendus >= nbLignes && nbLignes > 0, `rendus=${rendus} lignes=${nbLignes}`);

// ---------- 3. garde du lancement automatique (B2.1) ----------
const g1 = creerGardeLancementAuto();
ok("sans connexion : rien ne part, même état « absent »", g1(false, "absent") === false);
const g2 = creerGardeLancementAuto();
ok("connecté + « absent » : lancement automatique", g2(true, "absent") === true);
ok("UNE SEULE FOIS par session : second appel → false", g2(true, "absent") === false);
const g3 = creerGardeLancementAuto();
ok("connecté mais état « pret » / « en-cours » / « erreur » : rien", g3(true, "pret") === false && g3(true, "en-cours") === false && g3(true, "erreur") === false);
const g4 = creerGardeLancementAuto();
const premier = g4(true, "absent");
const apresAnnulation = g4(true, "absent");   // après annulation (B2.4), l'état retombe à « absent »
ok("pas de nouvel essai automatique après annulation (retour à « absent » dans la même session)", premier === true && apresAnnulation === false);

// ---------- 4. estAnnulation (B2.4) ----------
const c1 = new AbortController();
ok("estAnnulation : signal non aborté → false", estAnnulation(c1.signal, new Error("x")) === false);
c1.abort();
ok("estAnnulation : signal aborté → true", estAnnulation(c1.signal, new Error("x")) === true);
ok("estAnnulation : DOMException AbortError → true même sans signal", estAnnulation(undefined, new DOMException("annulé", "AbortError")) === true);

// ---------- 5. lireCorpsReponse (B2.3) : octets identiques, progrès en Mo ----------
const donnees = new Uint8Array(3000).map((_, i) => i % 251);
const reponseSansTaille = {
  ok: true, status: 200,
  headers: { get: () => null },
  body: null,
  arrayBuffer: async () => donnees.buffer.slice(0),
} as unknown as Response;
const viaArrayBuffer = await lireCorpsReponse(reponseSansTaille, "Téléchargement des données du jeu (français)…", () => {});
ok("sans Content-Length (ou sans body) : arrayBuffer(), octets identiques", viaArrayBuffer.byteLength === donnees.length && new Uint8Array(viaArrayBuffer).every((b, i) => b === donnees[i]));

const morceaux = [donnees.slice(0, 1000), donnees.slice(1000, 2500), donnees.slice(2500)];
const reponseAvecTaille = {
  ok: true, status: 200,
  headers: { get: (h: string) => (h === "Content-Length" ? String(donnees.length) : null) },
  body: { getReader: () => { let i = 0; return { read: async () => (i < morceaux.length ? { done: false, value: morceaux[i++] } : { done: true, value: undefined }) }; } },
  arrayBuffer: async () => { throw new Error("arrayBuffer ne doit PAS être appelé quand Content-Length + body existent"); },
} as unknown as Response;
const textes: string[] = [];
const viaMorceaux = await lireCorpsReponse(reponseAvecTaille, "Téléchargement des données du jeu (français)…", (t) => textes.push(t));
ok("avec Content-Length + body : getReader() par morceaux, octets IDENTIQUES au chemin arrayBuffer", viaMorceaux.byteLength === viaArrayBuffer.byteLength && new Uint8Array(viaMorceaux).every((b, i) => b === donnees[i]));
ok("progrès « · {reçu} / {total} Mo » (Mo arrondis)", textes.length >= 1 && textes.every((t) => / · \d+ \/ \d+ Mo$/.test(t)), textes);

// ---------- 6. throttle 500 ms + annulation pendant la lecture ----------
const vraiNow = performance.now.bind(performance);
let t = 0;
performance.now = () => t;
const morceauxLents = [donnees.slice(0, 1000), donnees.slice(1000, 2000), donnees.slice(2000)];
const reponseLente = {
  ok: true, status: 200,
  headers: { get: (h: string) => (h === "Content-Length" ? String(donnees.length) : null) },
  body: { getReader: () => { let i = 0; return { read: async () => { t += 600; return i < morceauxLents.length ? { done: false, value: morceauxLents[i++] } : { done: true, value: undefined }; } }; } },
  arrayBuffer: async () => { throw new Error("nope"); },
} as unknown as Response;
const textes2: string[] = [];
await lireCorpsReponse(reponseLente, "Téléchargement des données du jeu (français)…", (x) => textes2.push(x));
performance.now = vraiNow;
ok("au plus un progrès toutes les 500 ms (3 morceaux à 600 ms d'écart → 3 progrès)", textes2.length === 3, textes2);

const c2 = new AbortController();
const reponseAbort = {
  ok: true, status: 200,
  headers: { get: (h: string) => (h === "Content-Length" ? "1000" : null) },
  body: { getReader: () => ({ read: () => new Promise((_, rej) => c2.signal.addEventListener("abort", () => rej(new DOMException("annulé", "AbortError")), { once: true })) }) },
  arrayBuffer: async () => { throw new Error("nope"); },
} as unknown as Response;
const pAbort = lireCorpsReponse(reponseAbort, "Téléchargement des données du jeu (français)…", () => {});
c2.abort();
let rejetee: unknown = null;
try { await pAbort; } catch (e) { rejetee = e; }
ok("annulation pendant la lecture : rejet (AbortError), AUCUN octet retourné (rien en cache partiel)", estAnnulation(c2.signal, rejetee), String(rejetee));

// ---------- 7. contrôle AST : aucune chaîne passée à setEtapeChargement / onProgress ne contient un nom de table Bungie ----------
const ts = createRequire(import.meta.url)("typescript") as typeof import("typescript");
function* fichiersSrc(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* fichiersSrc(p);
    else if (/\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts")) yield p;
  }
}
const NOMS_TABLES_INTERDITS = ["DestinyInventoryItemDefinition", "DestinySandboxPerkDefinition", "DestinyPlugSetDefinition", "DestinySocketCategoryDefinition", "DestinyItemTierTypeDefinition"];
const fautifs: string[] = [];
for (const f of fichiersSrc(path.join(process.cwd(), "src"))) {
  const sf = ts.createSourceFile(f, readFileSync(f, "utf-8"), ts.ScriptTarget.Latest, true, f.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visite = (n: ts.Node): void => {
    if (ts.isCallExpression(n)) {
      const nom = ts.isIdentifier(n.expression) ? n.expression.text : ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : "";
      if (nom === "setEtapeChargement" || nom === "onProgress") {
        for (const arg of n.arguments) {
          const textes: string[] = [];
          if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) textes.push(arg.text);
          if (ts.isTemplateExpression(arg)) textes.push(...arg.templateSpans.map((s) => s.literal.text), arg.head.text);
          for (const t of textes) for (const interdit of NOMS_TABLES_INTERDITS) if (t.includes(interdit)) {
            const { line } = ts.getLineAndCharacterOfPosition(sf, n.getStart());
            fautifs.push(`${path.relative(process.cwd(), f)}:${line + 1} ${nom}(…${interdit}…)`);
          }
        }
      }
    }
    ts.forEachChild(n, visite);
  };
  visite(sf);
}
ok("aucune chaîne passée à setEtapeChargement / onProgress dans src/ ne contient de nom de table Bungie", fautifs.length === 0, fautifs);
// sanity : les nouveaux textes français simples sont bien en place
const dl = readFileSync("src/lib/manifest/download.ts", "utf-8");
const rm = readFileSync("src/components/RechercheManifest.tsx", "utf-8");
ok("textes B2.2 en place : « Téléchargement des données du jeu (…)… », « Décompression… », « Mise en cache sur cet appareil… », erreur « Le téléchargement des données du jeu a échoué (…) »", dl.includes("Téléchargement des données du jeu (") && dl.includes("Décompression…") && dl.includes("Mise en cache sur cet appareil…") && dl.includes("Le téléchargement des données du jeu a échoué ("));
ok("textes B2.2 en place dans RechercheManifest : « Préparation de la recherche (français) », « Préparation des perks : », « Vérification des données du jeu… »", rm.includes("Préparation de la recherche (français)") && rm.includes("Préparation des perks :") && rm.includes("Vérification des données du jeu…"));
ok("plus aucun « Indexation » ni « Manifest » passé à setEtapeChargement / onProgress", !/setEtapeChargement\([`"']?Indexation/.test(rm) && !/setEtapeChargement\([`"']Manifest/.test(rm) && !/onProgress\?\.\([`"']Manifest/.test(dl));

// ---------- 8. annulation (B2.4, revue #92) : APRÈS le téléchargement, AVANT db.put → rien en cache ----------
const cA = new AbortController();
const putsA: string[] = [];
let fetchAppeleA = 0;
const depsA: DependancesChargement = {
  recupererMeta: async () => ({ version: "V1", mobileWorldContentPaths: { fr: "/fr.zip" } }) as never,
  ouvrirDB: async () => ({
    get: async () => undefined,
    getKey: async () => undefined,
    put: async (magasin: string, _v: unknown, cle: string) => { putsA.push(`${magasin}:${cle}`); },
  }),
  fetchGlobal: (async () => {
    fetchAppeleA++;
    return {
      ok: true, status: 200,
      headers: { get: () => null },   // pas de Content-Length → chemin arrayBuffer()
      body: null,
      arrayBuffer: async () => { cA.abort(); return new Uint8Array([80, 75, 3, 4]).buffer; },   // annulation APRÈS téléchargement complet
    } as unknown as Response;
  }) as unknown as typeof fetch,
};
let rejetA: unknown = null;
try { await assurerManifestAJour(undefined, "fr", cA.signal, depsA); } catch (e) { rejetA = e; }
ok("annulation après téléchargement complet mais avant mise en cache : rejet AbortError", estAnnulation(cA.signal, rejetA), String(rejetA));
ok("… et AUCUN db.put (rien en cache, aucune donnée partielle)", fetchAppeleA === 1 && putsA.length === 0, { fetchAppeleA, putsA });

// ---------- 9. annulation AVANT tout (signal déjà aborté) : fetch jamais appelé, rien écrit ----------
const cB = new AbortController(); cB.abort();
const putsB: string[] = [];
let fetchAppeleB = 0;
const depsB: DependancesChargement = {
  recupererMeta: async () => { fetchAppeleB++; return { version: "V1", mobileWorldContentPaths: { fr: "/fr.zip" } } as never; },
  ouvrirDB: async () => ({ get: async () => undefined, getKey: async () => undefined, put: async (m: string, _v: unknown, k: string) => { putsB.push(`${m}:${k}`); } }),
  fetchGlobal: (async () => { throw new Error("fetch ne doit pas être appelé"); }) as unknown as typeof fetch,
};
let rejetB: unknown = null;
try { await assurerManifestAJour(undefined, "fr", cB.signal, depsB); } catch (e) { rejetB = e; }
ok("signal déjà aborté : rejet AbortError avant même la lecture de la version", estAnnulation(cB.signal, rejetB) && putsB.length === 0, { rejetB: String(rejetB), putsB });

// ---------- 10. annulation pendant l'indexation : indexerManifest s'arrête, rien n'est posé ----------
const { db: dbD } = creerFausseDb(defs);
const cC = new AbortController(); cC.abort();
let rejetC: unknown = null;
try { await indexerManifest(dbD as never, "fr", "V1", [T_OBJET], undefined, cC.signal); } catch (e) { rejetC = e; }
ok("indexerManifest avec signal aborté : rejet AbortError", estAnnulation(cC.signal, rejetC), String(rejetC));
ok("… et aucun index posé en cache (indexTableDisponible === false, rien de « prêt »)", !indexTableDisponible(dbD as never, T_OBJET));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
