// FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - test de la MISE À JOUR AUTOMATIQUE du Manifest PÉRIMÉ et des règles de démarrage FR/EN. ⚠️ CHANGÉ (22/12/2026, C1-7, clarification Ory) : sur PC, FR+EN sont chargés quand EN est en cache ; FR à jour + EN absent ouvre FR depuis le cache puis télécharge EN automatiquement, sans annonce de mise à jour. EN: ⚠️ ADDED - automatic Manifest refresh and FR/EN startup rules; ⚠️ CHANGED - PC loads FR+EN when EN is cached; Ory clarification loads cached FR then downloads EN automatically when FR is current and EN is absent, without an update announcement.
import { decider, demarrerManifests, EtatCaches, LangueManifest } from "../../src/lib/manifest/demarrage";
import { etatCachesManifests, simulerManifestPerime, DependancesCacheManifest } from "../../src/lib/manifest/download";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 500)); };
type E = "a-jour" | "perime" | "absent";
const d = (fr?: E, en?: E) => decider({ fr, en } as EtatCaches);
const charge = (x: ReturnType<typeof decider>) => (x.action === "charger" ? `${x.langues.join("+")}/${x.raison}` : "rien");

// ---------- la décision, langue par langue ----------
ok("PC, FR ET EN à jour : chargement AUTOMATIQUE des deux depuis le cache, sans rien annoncer", charge(d("a-jour", "a-jour")) === "fr+en/a-jour");
ok("PC, FR périmé, EN à jour : le français est retéléchargé, puis les deux sont chargés", charge(d("perime", "a-jour")) === "fr+en/perime");
ok("PC, FR à jour, EN périmé : l'anglais est retéléchargé, puis les deux sont chargés", charge(d("a-jour", "perime")) === "fr+en/perime");
ok("PC, FR ET EN périmés : les deux sont retéléchargés", charge(d("perime", "perime")) === "fr+en/perime");
ok("PC, FR périmé et EN ABSENT : seul le français est retéléchargé, l'anglais n'est PAS téléchargé en douce", charge(d("perime", "absent")) === "fr/perime", charge(d("perime", "absent")));
ok("PC, FR à jour et EN absent : clarification Ory du 22/12, FR depuis le cache puis EN téléchargé automatiquement, raison absent", charge(d("a-jour", "absent")) === "fr+en/absent");
ok("FR ABSENT (premier lancement) : rien ne se lance seul, quelle que soit l'anglais (le tout premier téléchargement reste un clic)", [d("absent", "absent"), d("absent", "a-jour"), d("absent", "perime"), d(undefined, "perime")].every((x) => charge(x) === "rien"));
ok("état inconnu (hors ligne, Bungie indisponible : null) ou vide : rien", charge(decider(null)) === "rien" && charge(decider(undefined)) === "rien" && charge(decider({})) === "rien");
ok("PC : FR à jour / EN absent charge FR+EN avec raison absent ; FR périmé / EN absent reste FR seul", charge(d("a-jour", "absent")) === "fr+en/absent" && charge(d("perime", "absent")) === "fr/perime" && charge(d("a-jour", "a-jour")) === "fr+en/a-jour" && charge(d("a-jour", "perime")) === "fr+en/perime");
// ---------- l'enchaînement ----------
const appels: string[] = [];
// FR : l'abréviation d'un message est son premier SYMBOLE (un émoji peut occuper deux unités de texte). EN: first symbol.
const fabrique = (etat: EtatCaches | null, reussite = true) => ({ lireEtat: async () => { appels.push("etat"); return etat; }, charger: async (l: LangueManifest[]) => { appels.push("charger:" + l.join("+")); return reussite; }, annoncer: (m: string | null) => { appels.push("msg:" + (m === null ? "null" : /téléchargement en cours/.test(m) ? "en-cours" : [...m][0])); } });
appels.length = 0; const r1 = await demarrerManifests(fabrique({ fr: "perime", en: "absent" }));
ok("Manifest FR périmé et EN absent : annonce AVANT de télécharger, télécharge UNE fois le français seul, puis annonce ✅", appels.join("|") === "etat|msg:en-cours|charger:fr|msg:✅" && r1.reussi === true, appels);
appels.length = 0; const m: string[] = []; await demarrerManifests({ ...fabrique({ fr: "perime", en: "perime" }), annoncer: (x) => { if (x) m.push(x); } });
ok("l'annonce « en cours » est FA-MAN-05 et nomme le français ET l'anglais quand les deux sont périmés", m[0].startsWith("Bungie a publié une mise à jour des données : téléchargement en cours.") && !/Manifest/.test(m[0]) && /français et anglais/.test(m[0]) && /100 Mo par langue/.test(m[0]), m);
appels.length = 0; const r2 = await demarrerManifests(fabrique({ fr: "perime", en: "a-jour" }, false));
ok("ÉCHEC du téléchargement : message ⚠️, aucun second essai automatique, appel FR+EN conforme à la décision", appels.join("|") === "etat|msg:en-cours|charger:fr+en|msg:⚠" && r2.reussi === false, appels);
appels.length = 0; await demarrerManifests(fabrique({ fr: "a-jour", en: "a-jour" }));
ok("tout à jour : message effacé puis chargement des DEUX langues ; AUCUNE annonce de mise à jour", appels.join("|") === "etat|msg:null|charger:fr+en", appels);
appels.length = 0; await demarrerManifests(fabrique({ fr: "absent", en: "absent" })); await demarrerManifests(fabrique(null));
ok("premier lancement ou état inconnu : AUCUN chargement et AUCUN message", !appels.some((a) => a.startsWith("charger") || a.startsWith("msg")) && appels.filter((a) => a === "etat").length === 2, appels);
appels.length = 0; await demarrerManifests(fabrique({ fr: "a-jour", en: "absent" }));
ok("PC, FR à jour et EN absent : l'enchaînement charge FR+EN, message effacé, sans annonce de mise à jour", appels.join("|") === "etat|msg:null|charger:fr+en", appels);
// ---------- ⚠️ TÉLÉPHONE : mode « français seul » inchangé ----------
const t = (fr?: E, en?: E) => decider({ fr, en } as EtatCaches, true);
ok("⚠️ téléphone, FR à jour (même EN absent) : chargement AUTOMATIQUE du français seul depuis le cache", charge(t("a-jour", "absent")) === "fr/a-jour");
ok("⚠️ téléphone, FR à jour et EN à jour : le français SEUL est chargé (l'anglais n'est jamais chargé sur téléphone)", charge(t("a-jour", "a-jour")) === "fr/a-jour");
ok("⚠️ téléphone, FR périmé (quel que soit l'anglais) : seul le français est retéléchargé automatiquement", charge(t("perime", "absent")) === "fr/perime" && charge(t("perime", "a-jour")) === "fr/perime" && charge(t("perime", "perime")) === "fr/perime");
ok("⚠️ téléphone, FR ABSENT ou état inconnu : rien ne se lance seul", [t("absent", "absent"), t("absent", "a-jour"), t(undefined, "perime")].every((x) => charge(x) === "rien") && charge(decider(null, true)) === "rien");
appels.length = 0; await demarrerManifests(fabrique({ fr: "a-jour", en: "absent" }), true);
ok("⚠️ téléphone : l'enchaînement complet ne charge QUE le français", appels.join("|") === "etat|msg:null|charger:fr", appels);
appels.length = 0; await demarrerManifests(fabrique({ fr: "perime", en: "absent" }), true);
ok("⚠️ téléphone, FR périmé : annonce qui ne nomme QUE le français, puis téléchargement du français seul", appels.join("|") === "etat|msg:en-cours|charger:fr|msg:✅", appels);
// ---------- la lecture de l'état des caches (fausse base qui refuse toute écriture) ----------
const stockage = (meta: Record<string, unknown>, manifest: Record<string, unknown>, versionBungie = "V2", pannes: { meta?: boolean; db?: boolean } = {}): DependancesCacheManifest & { ecritures: string[] } => {
  const ecritures: string[] = [];
  const magasin = (n: string) => (n === "meta" ? meta : manifest);
  return { ecritures, recupererMeta: async () => { if (pannes.meta) throw new Error("hors ligne"); return { version: versionBungie }; }, ouvrirDB: async () => { if (pannes.db) throw new Error("IndexedDB inaccessible"); return { get: async (n, k) => magasin(n)[k], getKey: async (n, k) => (magasin(n)[k] === undefined ? undefined : k), put: async (n, v, k) => { ecritures.push(`${n}:${k}`); magasin(n)[k] = v; } }; } };
};
const K = (l: string) => ({ v: `manifestVersion_${l}_v2`, s: `sqlite_${l}_v2` });
const dep1 = stockage({ [K("fr").v]: "V2", [K("en").v]: "V1", [K("de").v]: "V2", [K("es").v]: undefined }, { [K("fr").s]: 1, [K("en").s]: 1, [K("es").s]: 1 });
const etat1 = await etatCachesManifests(["fr", "en", "de", "es", "it"], dep1);
ok("état de chaque langue : à jour, périmé ou absent selon le fichier et la version", JSON.stringify(etat1) === JSON.stringify({ fr: "a-jour", en: "perime", de: "absent", es: "perime", it: "absent" }), etat1);
ok("la lecture n'écrit RIEN : ni version, ni fichier", dep1.ecritures.length === 0, dep1.ecritures);
ok("hors ligne ou base locale inaccessible : état INCONNU (null), pas de téléchargement sur un doute", (await etatCachesManifests(["fr"], stockage({}, {}, "V2", { meta: true }))) === null && (await etatCachesManifests(["fr"], stockage({}, {}, "V2", { db: true }))) === null);
// ---------- l'outil de simulation (mode développement) ----------
const dep2 = stockage({ [K("fr").v]: "V2", [K("en").v]: "V2" }, { [K("fr").s]: 1 });
const marquees = await simulerManifestPerime(["fr", "en"], dep2);
const etat2 = await etatCachesManifests(["fr", "en"], dep2);
ok("simulation : seule la langue DÉJÀ en cache est marquée ; celle sans fichier est laissée intacte", JSON.stringify(marquees) === JSON.stringify(["fr"]) && dep2.ecritures.length === 1 && etat2?.fr === "perime" && etat2?.en === "absent", [marquees, dep2.ecritures, etat2]);
ok("après simulation FR périmé / EN absent : retéléchargement du français seul, jamais de l'anglais absent", charge(decider(etat2 as EtatCaches)) === "fr/perime", etat2);
console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
