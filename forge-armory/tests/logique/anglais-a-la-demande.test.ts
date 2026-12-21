// FR : ⚠️ AJOUT (21/12/2026, C1-5, BUG-blocage-chargement) - tests de la préparation de l'anglais à la première recherche : promesse mémorisée et partagée, cache absent/inconnu sans téléchargement, nouvel essai après échec, téléphone exclu et chargement manuel forcé. Aucune interface ni vrai téléchargement. / EN: ⚠️ ADDED - tests for on-demand English preparation: shared/memorized promise, absent/unknown cache without download, retry after failure, phone exclusion and forced manual load. No UI or real download.
import type { Database } from "sql.js";
import { creerPreparationAnglaisALaDemande } from "../../src/lib/manifest/anglaisALaDemande";
import type { DependancesAnglaisALaDemande, OptionsPreparationAnglais } from "../../src/lib/manifest/anglaisALaDemande";
import type { ResultatManifest } from "../../src/lib/manifest/download";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 500)); };
const db = {} as Database;
const resultat: ResultatManifest = { db, version: "V-test" };
type Etat = "a-jour" | "perime" | "absent" | null | undefined;
type Assurer = DependancesAnglaisALaDemande["assurerAJour"];
type Indexer = DependancesAnglaisALaDemande["indexer"];
const dep = (etat: Etat | (() => Etat), assurer: Assurer, indexer: Indexer, telephone = false): DependancesAnglaisALaDemande => ({
  telephone,
  lireEtat: async () => typeof etat === "function" ? etat() : etat,
  assurerAJour: assurer,
  indexer,
});
const reussite: Assurer = async () => resultat;
const indexReussi: Indexer = async () => {};

// ---------- deux recherches rapprochées, puis mémorisation du succès ----------
{
  const appels: string[] = [];
  let terminer!: (r: ResultatManifest) => void;
  const attente = new Promise<ResultatManifest>((r) => { terminer = r; });
  const preparer = creerPreparationAnglaisALaDemande(dep("a-jour", async () => { appels.push("assurer"); return attente; }, async () => { appels.push("indexer"); }));
  const p1 = preparer();
  const p2 = preparer();
  ok("deux appels rapprochés retournent EXACTEMENT la même promesse", p1 === p2);
  terminer(resultat);
  const recu = await p1;
  await p2;
  ok("une seule préparation pour deux recherches : état, assurance à jour puis indexation, une fois chacun", recu === db && appels.join("|") === "assurer|indexer", appels);
  const appelsAvant = appels.join("|");
  const p3 = preparer();
  ok("après succès, la promesse résolue est mémorisée : aucun nouvel état, téléchargement ou index", p3 === p1 && appels.join("|") === appelsAvant && await p3 === db, appels);
}

// ---------- absent et inconnu : rien à télécharger, mais nouvel essai possible ----------
{
  let etat: Etat = "absent";
  let assurances = 0, indexations = 0;
  const preparer = creerPreparationAnglaisALaDemande(dep(() => etat, async () => { assurances++; return resultat; }, async () => { indexations++; }));
  const absent = await preparer();
  ok("anglais ABSENT : aucune préparation, aucun téléchargement ni indexation", absent === null && assurances === 0 && indexations === 0, [absent, assurances, indexations]);
  etat = "a-jour";
  const apresCache = await preparer();
  ok("si l'anglais apparaît ensuite en cache, la recherche suivante peut le préparer", apresCache === db && assurances === 1 && indexations === 1, [apresCache, assurances, indexations]);
}
{
  let etat: Etat = null;
  let assurances = 0;
  const preparer = creerPreparationAnglaisALaDemande(dep(() => etat, async () => { assurances++; return resultat; }, indexReussi));
  const inconnu = await preparer();
  const assurancesInconnu = assurances;
  etat = "a-jour";
  const nouvelEssai = await preparer();
  ok("état INCONNU (décision Ory) : rien sur un doute, ligne FR gérée par l'appelant, puis nouvel essai à la recherche suivante", inconnu === null && assurancesInconnu === 0 && nouvelEssai === db && assurances === 1, [inconnu, nouvelEssai, assurancesInconnu, assurances]);
}

// ---------- téléphone ----------
{
  let lectures = 0, assurances = 0, indexations = 0;
  const preparer = creerPreparationAnglaisALaDemande({
    telephone: true,
    lireEtat: async () => { lectures++; return "a-jour"; },
    assurerAJour: async () => { assurances++; return resultat; },
    indexer: async () => { indexations++; },
  });
  const recu = await preparer({ forcer: true });
  ok("téléphone : JAMAIS d'anglais, même avec chargement forcé ; aucun état lu ni travail lancé", recu === null && lectures === 0 && assurances === 0 && indexations === 0, [recu, lectures, assurances, indexations]);
}

// ---------- périmé : assurance à jour (retéléchargement si besoin + ouverture), puis indexation ----------
{
  const appels: string[] = [];
  const options: OptionsPreparationAnglais = { forcer: false };
  const recus: OptionsPreparationAnglais[] = [];
  const preparer = creerPreparationAnglaisALaDemande(dep("perime", async (o) => { appels.push("assurer-ajour-ouvrir"); recus.push(o); return resultat; }, async (r, o) => { appels.push("indexer"); recus.push(o); }));
  const recu = await preparer(options);
  ok("anglais PÉRIMÉ : `assurerManifestAJour` retélécharge si besoin puis ouvre, AVANT l'indexation ; options transmises aux deux étapes", recu === db && appels.join("|") === "assurer-ajour-ouvrir|indexer" && recus[0] === options && recus[1] === options, [appels, recus]);
}

// ---------- échec : la promesse est libérée et la recherche suivante retente ----------
{
  let assurances = 0, indexations = 0;
  const preparer = creerPreparationAnglaisALaDemande(dep("a-jour", async () => { assurances++; if (assurances === 1) throw new Error("réseau"); return resultat; }, async () => { indexations++; }));
  let premierErreur = false;
  try { await preparer(); } catch { premierErreur = true; }
  const second = await preparer();
  ok("échec de téléchargement/ouverture : premier appel en erreur, deuxième recherche REUSSIE avec une nouvelle préparation", premierErreur && second === db && assurances === 2 && indexations === 1, [premierErreur, second, assurances, indexations]);
}
{
  let assurances = 0, indexations = 0;
  const preparer = creerPreparationAnglaisALaDemande(dep("a-jour", async () => { assurances++; return resultat; }, async () => { indexations++; if (indexations === 1) throw new Error("index"); }));
  let premierErreur = false;
  try { await preparer(); } catch { premierErreur = true; }
  const second = await preparer();
  ok("échec d'indexation : la recherche suivante retente toute la préparation, sans promesse d'échec mémorisée", premierErreur && second === db && assurances === 2 && indexations === 2, [premierErreur, second, assurances, indexations]);
}

// ---------- bouton manuel : force FR+EN même si EN est absent (téléphone déjà exclu ci-dessus) ----------
{
  let assurances = 0, indexations = 0;
  const preparer = creerPreparationAnglaisALaDemande(dep("absent", async () => { assurances++; return resultat; }, async () => { indexations++; }));
  const recu = await preparer({ forcer: true });
  ok("chargement MANUEL forcé : l'anglais absent est bien téléchargé/ouvert/indexé, comme le bouton FR+EN actuel", recu === db && assurances === 1 && indexations === 1, [recu, assurances, indexations]);
}

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
