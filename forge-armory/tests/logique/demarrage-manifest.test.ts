// FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - test de la MISE À JOUR AUTOMATIQUE du Manifest PÉRIMÉ (demande de l'utilisateur : « si le Manifest est périmé, et uniquement dans ce cas, téléchargement du nouveau ») : toutes les combinaisons d'états du français et de l'anglais, l'enchaînement des appels et des messages, la lecture de l'état des caches avec une
// FAUSSE base qui refuse toute écriture (la lecture ne doit jamais rien modifier), et l'outil de simulation du mode développement. Aucun téléchargement réel. EN: ⚠️ ADDED - test of the automatic refresh of an OUTDATED Manifest, and ONLY in that case.
import { decider, demarrerManifests, EtatCaches, LangueManifest } from "../../src/lib/manifest/demarrage";
import { etatCachesManifests, simulerManifestPerime, DependancesCacheManifest } from "../../src/lib/manifest/download";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 500)); };
type E = "a-jour" | "perime" | "absent";
const d = (fr?: E, en?: E) => decider({ fr, en } as EtatCaches);
const charge = (x: ReturnType<typeof decider>) => (x.action === "charger" ? `${x.langues.join("+")}/${x.raison}` : "rien");

// ---------- la décision, langue par langue ----------
// FR : ⚠️ CHANGÉ (21/12/2026, C1-5, BUG-blocage-chargement) - sur PC aussi, seul le FRANÇAIS décide du démarrage ; l'anglais est préparé plus tard à la recherche. / EN: ⚠️ CHANGED - on PC too, only French decides startup; English is prepared later on search.
ok("PC, FR ET EN à jour : chargement AUTOMATIQUE du français SEUL depuis le cache, sans rien annoncer", charge(d("a-jour", "a-jour")) === "fr/a-jour");
ok("PC, FR périmé, EN à jour : seul le français est retéléchargé", charge(d("perime", "a-jour")) === "fr/perime");
ok("PC, FR à jour, EN périmé : le français SEUL est chargé depuis le cache ; l'anglais périmé n'est PAS retéléchargé au démarrage", charge(d("a-jour", "perime")) === "fr/a-jour");
ok("PC, FR ET EN périmés : seul le français est retéléchargé au démarrage", charge(d("perime", "perime")) === "fr/perime");
ok("PC, FR périmé et EN ABSENT : seul le français est retéléchargé, l'anglais n'est PAS téléchargé en douce", charge(d("perime", "absent")) === "fr/perime", charge(d("perime", "absent")));
ok("PC, FR à jour et EN absent : le français SEUL est chargé depuis le cache, sans attendre un clic", charge(d("a-jour", "absent")) === "fr/a-jour");
ok("FR ABSENT (premier lancement) : rien ne se lance seul, quelle que soit l'anglais (le tout premier téléchargement reste un clic)", [d("absent", "absent"), d("absent", "a-jour"), d("absent", "perime"), d(undefined, "perime")].every((x) => charge(x) === "rien"));
ok("état inconnu (hors ligne, Bungie indisponible : null) ou vide : rien", charge(decider(null)) === "rien" && charge(decider(undefined)) === "rien" && charge(decider({})) === "rien");
ok("PC : dans TOUTES les combinaisons FR/EN, la décision ne contient JAMAIS \"en\"", [d("a-jour", "a-jour"), d("a-jour", "perime"), d("a-jour", "absent"), d("perime", "a-jour"), d("perime", "perime"), d("perime", "absent")].every((x) => x.action === "rien" || x.langues.join("+") === "fr"));
// ---------- l'enchaînement ----------
const appels: string[] = [];
// FR : l'abréviation d'un message est son premier SYMBOLE (un émoji peut occuper deux unités de texte). EN: first symbol.
const fabrique = (etat: EtatCaches | null, reussite = true) => ({ lireEtat: async () => { appels.push("etat"); return etat; }, charger: async (l: LangueManifest[]) => { appels.push("charger:" + l.join("+")); return reussite; }, annoncer: (m: string | null) => { appels.push("msg:" + (m === null ? "null" : /téléchargement en cours/.test(m) ? "en-cours" : [...m][0])); } });   // ⚠️ CHANGÉ (15/12/2026, lot B, B7) : le bandeau « en cours » est le message FA-MAN-05 (plus de 🔄).
appels.length = 0; const r1 = await demarrerManifests(fabrique({ fr: "perime", en: "absent" }));
ok("Manifest périmé : annonce 🔄 AVANT de télécharger, télécharge UNE fois (français seul), puis annonce ✅", appels.join("|") === "etat|msg:en-cours|charger:fr|msg:✅" && r1.reussi === true, appels);
appels.length = 0; const m: string[] = []; await demarrerManifests({ ...fabrique({ fr: "perime", en: "perime" }), annoncer: (x) => { if (x) m.push(x); } });
// ⚠️ CHANGÉ (15/12/2026, lot B, B7 + demande d'Ory) : l'annonce « en cours » est le message EXACT FA-MAN-05 (plus de mot « Manifest »), suivie des langues et de la taille.
ok("l'annonce « en cours » est FA-MAN-05 (message exact, sans « Manifest »), suivie du français SEUL et de la taille, jamais de l'anglais au démarrage", m[0].startsWith("Bungie a publié une mise à jour des données : téléchargement en cours.") && !/Manifest/.test(m[0]) && /français/.test(m[0]) && !/anglais/.test(m[0]) && /100 Mo par langue/.test(m[0]), m);
appels.length = 0; const r2 = await demarrerManifests(fabrique({ fr: "perime", en: "a-jour" }, false));
ok("ÉCHEC du téléchargement : message ⚠️ qui renvoie au bouton manuel, aucun second essai automatique et jamais l'anglais au démarrage", appels.join("|") === "etat|msg:en-cours|charger:fr|msg:⚠" && r2.reussi === false, appels);
appels.length = 0; await demarrerManifests(fabrique({ fr: "a-jour", en: "a-jour" }));
ok("tout à jour : message effacé puis chargement du FRANÇAIS SEUL ; AUCUNE annonce de mise à jour", appels.join("|") === "etat|msg:null|charger:fr", appels);
appels.length = 0; await demarrerManifests(fabrique({ fr: "absent", en: "absent" })); await demarrerManifests(fabrique(null));
ok("premier lancement ou état inconnu : AUCUN chargement et AUCUN message (deux démarrages de suite)", !appels.some((a) => a.startsWith("charger") || a.startsWith("msg")) && appels.filter((a) => a === "etat").length === 2, appels);
appels.length = 0; await demarrerManifests(fabrique({ fr: "a-jour", en: "absent" }));
ok("PC, FR à jour et EN absent : l'enchaînement complet charge le français SEUL, message effacé, sans annonce", appels.join("|") === "etat|msg:null|charger:fr", appels);
// ---------- ⚠️ TÉLÉPHONE : mode « français seul » (spec mobile-phase-0 §2.4) ----------
const t = (fr?: E, en?: E) => decider({ fr, en } as EtatCaches, true);
ok("⚠️ téléphone, FR à jour (même EN absent) : chargement AUTOMATIQUE du français seul depuis le cache — sans ce changement, le téléphone redemanderait un clic à chaque visite", charge(t("a-jour", "absent")) === "fr/a-jour");
ok("⚠️ téléphone, FR à jour et EN à jour : le français SEUL est chargé (l'anglais n'est jamais chargé sur téléphone)", charge(t("a-jour", "a-jour")) === "fr/a-jour");
ok("⚠️ téléphone, FR périmé (quel que soit l'anglais) : seul le français est retéléchargé automatiquement", charge(t("perime", "absent")) === "fr/perime" && charge(t("perime", "a-jour")) === "fr/perime" && charge(t("perime", "perime")) === "fr/perime");
ok("⚠️ téléphone, FR ABSENT (premier lancement) ou état inconnu : rien ne se lance seul (le tout premier téléchargement reste un clic)", [t("absent", "absent"), t("absent", "a-jour"), t(undefined, "perime")].every((x) => charge(x) === "rien") && charge(decider(null, true)) === "rien");
ok("PC (sans le drapeau téléphone) : FR à jour + EN absent charge désormais le FRANÇAIS SEUL, comme les autres combinaisons PC", charge(d("a-jour", "absent")) === "fr/a-jour");
appels.length = 0; await demarrerManifests(fabrique({ fr: "a-jour", en: "absent" }), true);
ok("⚠️ téléphone : l'enchaînement complet ne charge QUE le français (pas d'annonce de mise à jour, message effacé)", appels.join("|") === "etat|msg:null|charger:fr", appels);
appels.length = 0; await demarrerManifests(fabrique({ fr: "perime", en: "absent" }), true);
ok("⚠️ téléphone, FR périmé : annonce 🔄 qui ne nomme QUE le français, puis téléchargement du français seul", appels.join("|") === "etat|msg:en-cours|charger:fr|msg:✅", appels);
// ---------- la lecture de l'état des caches (fausse base qui refuse toute écriture) ----------
const stockage = (meta: Record<string, unknown>, manifest: Record<string, unknown>, versionBungie = "V2", pannes: { meta?: boolean; db?: boolean } = {}): DependancesCacheManifest & { ecritures: string[] } => {
  const ecritures: string[] = [];
  const magasin = (n: string) => (n === "meta" ? meta : manifest);
  return { ecritures, recupererMeta: async () => { if (pannes.meta) throw new Error("hors ligne"); return { version: versionBungie }; }, ouvrirDB: async () => { if (pannes.db) throw new Error("IndexedDB inaccessible"); return { get: async (n, k) => magasin(n)[k], getKey: async (n, k) => (magasin(n)[k] === undefined ? undefined : k), put: async (n, v, k) => { ecritures.push(`${n}:${k}`); magasin(n)[k] = v; } }; } };
};
const K = (l: string) => ({ v: `manifestVersion_${l}_v2`, s: `sqlite_${l}_v2` });   // ⚠️ « v2 » = VERSION_FORMAT_CACHE de download.ts : si ce numéro change, ce test le signale
const dep1 = stockage({ [K("fr").v]: "V2", [K("en").v]: "V1", [K("de").v]: "V2", [K("es").v]: undefined }, { [K("fr").s]: 1, [K("en").s]: 1, [K("es").s]: 1 });
const etat1 = await etatCachesManifests(["fr", "en", "de", "es", "it"], dep1);
ok("état de chaque langue : à jour (même version), périmé (version différente), absent (aucun fichier, même si une version traîne), périmé (fichier présent mais version inconnue), absent (rien du tout)", JSON.stringify(etat1) === JSON.stringify({ fr: "a-jour", en: "perime", de: "absent", es: "perime", it: "absent" }), etat1);
ok("la lecture n'écrit RIEN : ni version, ni fichier", dep1.ecritures.length === 0, dep1.ecritures);
ok("hors ligne (version Bungie illisible) ou base locale inaccessible : l'état est INCONNU (null), pas « périmé » : on ne télécharge pas sur un doute", (await etatCachesManifests(["fr"], stockage({}, {}, "V2", { meta: true }))) === null && (await etatCachesManifests(["fr"], stockage({}, {}, "V2", { db: true }))) === null);
// FR : ⚠️ RETIRÉ (23/10/2026, audit) - le contrôle de `manifestsEnCacheAJour` est supprimé avec la fonction (code mort, aucun appelant en production). La règle « toutes les langues à jour » est couverte par `etatCachesManifests` (valeurs `a-jour`/`perime`/`absent` testées ci-dessus). / EN: ⚠️ REMOVED - the `manifestsEnCacheAJour` check went away with the function (dead code).
// ---------- l'outil de simulation (mode développement) ----------
const dep2 = stockage({ [K("fr").v]: "V2", [K("en").v]: "V2" }, { [K("fr").s]: 1 });   // FR en cache, EN sans fichier
const marquees = await simulerManifestPerime(["fr", "en"], dep2);
const etat2 = await etatCachesManifests(["fr", "en"], dep2);
ok("simulation : seule la langue DÉJÀ en cache est marquée (français) ; celle sans fichier est laissée intacte", JSON.stringify(marquees) === JSON.stringify(["fr"]) && dep2.ecritures.length === 1 && etat2?.fr === "perime" && etat2?.en === "absent", [marquees, dep2.ecritures, etat2]);
ok("après la simulation, le démarrage retélécharge exactement ce qui est « périmé » : le français seul, jamais l'anglais absent", charge(decider(etat2 as EtatCaches)) === "fr/perime", etat2);
console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
