// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B3.5) - tests des fonctions PURES de l'inventaire partagé (src/lib/inventairePartage.tsx), sans React : file de lecture (une seule lecture à la fois, même promesse), coalescence de marquerPerime (3 appels pendant une lecture → UNE seule relecture), transitions d'état (attente → en-cours → pret ; erreur sans boucle ; session expirée puis reconnexion → 1 relecture ; déconnexion → attente + objets null ; objets gardé pendant une relecture). / EN: tests of the PURE functions of the shared inventory, without React.
import {
  machineInitiale, transitionDebutLecture, transitionSucces, transitionEchec, transitionPerime,
  transitionSessionExpiree, transitionDeconnexion, transitionMembership, doitChargerAuto, consommerRelecture,
  creerFileLecture, type MachineInventaire,
} from "../../src/lib/inventairePartage";
import type { GearPiece } from "../../src/types/build";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(detail).slice(0, 600)); };
const pieces = (n: number): GearPiece[] => Array.from({ length: n }, (_, i) => ({ itemHash: 1000 + i, itemInstanceId: `i${i}`, nom: `P${i}`, slot: "cinetique" } as unknown as GearPiece));

// ---------- 1. file de lecture : une seule lecture à la fois, même promesse ----------
let appels = 0;
const file = creerFileLecture(async () => { appels++; await new Promise((r) => setTimeout(r, 30)); return "ok"; });
ok("file vide au départ", file.enCours() === false);
const p1 = file.demander();
const p2 = file.demander();
ok("deux demandes pendant une lecture → UNE SEULE lecture (même promesse)", p1 === p2 && file.enCours() === true);
const [r1, r2] = await Promise.all([p1, p2]);
ok("les deux demandes reçoivent le même résultat, la lecture n'a tourné qu'une fois", r1 === "ok" && r2 === "ok" && appels === 1 && file.enCours() === false, appels);
await file.demander();
ok("après la fin, une nouvelle demande relit (pas de boucle infinie, mais relecture possible)", appels === 2, appels);

// ---------- 2. transitions : attente → en-cours → pret ----------
let m: MachineInventaire = machineInitiale();
ok("état initial « attente », objets null", m.etat === "attente" && m.objets === null);
ok("chargement auto : membership+db présents et « attente » → oui", doitChargerAuto(m, true, true) === true);
ok("sans membership → non", doitChargerAuto(m, false, true) === false);
ok("sans db → non", doitChargerAuto(m, true, false) === false);
m = transitionDebutLecture(m);
ok("début de lecture → « en-cours »", m.etat === "en-cours");
ok("pendant la lecture, pas de second chargement auto", doitChargerAuto(m, true, true) === false);
const objets = pieces(5);
m = transitionSucces(m, objets, new Date(2026, 11, 15));
ok("succès → « pret », objets posés, chargeA renseigné, erreur null", m.etat === "pret" && m.objets === objets && m.chargeA !== null && m.erreur === null);
ok("« pret » → pas de chargement auto (pas de boucle)", doitChargerAuto(m, true, true) === false);

// ---------- 3. marquerPerime : « perime » puis relit UNE fois ; coalescence pendant une lecture ----------
let m2 = transitionSucces(machineInitiale(), pieces(3), new Date());
m2 = transitionPerime(m2);
ok("marquerPerime hors lecture → « perime »", m2.etat === "perime" && m2.relectureDemandee === false);
let m3 = transitionDebutLecture(transitionSucces(machineInitiale(), pieces(3), new Date()));   // relecture en cours
m3 = transitionPerime(m3); m3 = transitionPerime(m3); m3 = transitionPerime(m3);   // 3 appels pendant la lecture
ok("3 marquerPerime PENDANT une lecture → état toujours « en-cours », relectureDemandée armée UNE fois", m3.etat === "en-cours" && m3.relectureDemandee === true);
let c = consommerRelecture(m3);
ok("consommation → relire = true UNE fois, puis false", c.relire === true && c.machine.relectureDemandee === false && consommerRelecture(c.machine).relire === false);
ok("objets gardé pendant la relecture (pas de liste vide qui clignote)", m3.objets !== null && m3.objets.length === 3);

// ---------- 4. échec : « erreur » jusqu'à charger() explicite, pas de boucle ----------
let m4 = transitionDebutLecture(machineInitiale());
m4 = transitionEchec(m4, new Error("réseau"));
ok("échec → « erreur », erreur conservée, objets null", m4.etat === "erreur" && m4.erreur !== null && m4.objets === null);
ok("« erreur » → pas de chargement auto (pas de boucle)", doitChargerAuto(m4, true, true) === false);
m4 = transitionDebutLecture(m4);
ok("charger() explicite depuis « erreur » → « en-cours » (reprise manuelle possible)", m4.etat === "en-cours");

// ---------- 5. session expirée puis reconnexion → UNE relecture auto ----------
let m5 = transitionSucces(transitionDebutLecture(machineInitiale()), pieces(2), new Date());
m5 = transitionSessionExpiree(m5);
ok("session expirée → « erreur » (objets gardé)", m5.etat === "erreur" && m5.objets !== null);
let t = transitionMembership(m5, true);   // membership redevient présent
ok("reconnexion après erreur → « attente » + chargerAuto", t.machine.etat === "attente" && t.chargerAuto === true);
ok("puis le chargement auto repart UNE fois (attente + membership + db)", doitChargerAuto(t.machine, true, true) === true);
t = transitionMembership(t.machine, true);
ok("membership présent sans changement d'état → pas de relecture auto en rafale", t.chargerAuto === false);

// ---------- 6. déconnexion → « attente », objets null ----------
let m6 = transitionSucces(transitionDebutLecture(machineInitiale()), pieces(4), new Date());
t = transitionMembership(m6, false);
ok("déconnexion → « attente », objets = null, erreur null", t.machine.etat === "attente" && t.machine.objets === null && t.machine.erreur === null && t.chargerAuto === false);
ok("après déconnexion, pas de chargement auto sans membership", doitChargerAuto(t.machine, false, true) === false);
ok("transitionDeconnexion directe = idem", transitionDeconnexion().etat === "attente" && transitionDeconnexion().objets === null);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
