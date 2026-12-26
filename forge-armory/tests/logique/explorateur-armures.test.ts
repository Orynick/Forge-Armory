// FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-5a) - tests du module pur de l'explorateur des armures (filtrage commun Inventaire / Collection). / EN: ⚠️ ADDED - tests of the pure armor-explorer module (shared Inventory / Collection filtering).
import {
  CLES_ARMURES,
  filtrerArmuresExplorateur,
  REGLAGES_ARMURES_PAR_DEFAUT,
  type ArmureExplorable,
  type ContexteArmures,
  type ReglagesArmures,
} from "../../src/lib/forge/explorateurArmures";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 900)); };
const idem = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const cles = (liste: readonly ArmureExplorable[]) => liste.map((a) => a.cle);
const reglage = (partiel: Partial<ReglagesArmures>): ReglagesArmures => ({ ...REGLAGES_ARMURES_PAR_DEFAUT, ...partiel });

const ARMURES: ArmureExplorable[] = [
  { cle: "h1", hash: 5301, nom: "Casque de bastion", ensemble: "Bastion", classe: "titan", slot: "casque", rarete: "Légendaire", exotique: false, lieu: "titan", simulee: true, obtention: "obtenu", dansCollections: true },
  { cle: "h2", hash: 5301, nom: "Casque de bastion", ensemble: "Bastion", classe: "titan", slot: "casque", rarete: "Légendaire", exotique: false, lieu: "coffre", simulee: false, obtention: "obtenu", dansCollections: true },
  { cle: "p1", hash: 5302, nom: "Plastron exotique", ensemble: "Bastion", classe: "arcaniste", slot: "torse", rarete: "Exotique", exotique: true, obtention: "jamais", dansCollections: true },
  { cle: "g1", hash: 5311, nom: "Gants de bastion", ensemble: "Bastion", classe: "titan", slot: "gants", rarete: "Légendaire", exotique: false, dansCollections: true },
  { cle: "j1", hash: 5312, nom: "Jambières exotiques", classe: "chasseur", slot: "jambes", rarete: "Exotique", exotique: true, dansCollections: false },
];

const EFFETS: Record<string, string | null> = {
  h1: "Régénère de l'énergie sur les orbes de puissance",
  h2: "Régénère de l'énergie sur les orbes de puissance",
  p1: "Dégâts de zone, énergie vitale",   // ⚠️ CHANGÉ (26/12/2026, C2-5a relecture) : « énergie » SANS « puissance », pour prouver le ET.
  g1: null,   // effets inconnus
  j1: "Aucun effet particulier",
};

const ctx: ContexteArmures = {
  effetsDe: (a) => EFFETS[a.cle] ?? null,
};

const run = (texte: string, r: Partial<ReglagesArmures> = {}, c: ContexteArmures = ctx) => filtrerArmuresExplorateur(ARMURES, texte, reglage(r), c);

// --- base : tout, tri par nom (fr) ---
ok("texte vide + réglages par défaut : toutes les armures EN Collections, triées par nom (fr), tri stable", idem(cles(run("")), ["h1", "h2", "g1", "p1"]), cles(run("")));
ok("CLES_ARMURES = [\"effet\"]", idem([...CLES_ARMURES], ["effet"]), CLES_ARMURES);
ok("réglages par défaut neutres", idem(REGLAGES_ARMURES_PAR_DEFAUT, { classe: "toutes", slot: "tous", rarete: "toutes", ensemble: "tous", simulation: "toutes", doublons: "tous", lieu: "tous", obtention: "toutes", definitions: "collections" }), REGLAGES_ARMURES_PAR_DEFAUT);

// --- mots libres : règle « tous les mots », nom + ensemble ---
ok("mot libre « bastion » : trouvé dans le NOM de l'ensemble (h1, h2, p1, g1)", idem(cles(run("bastion")), ["h1", "h2", "g1", "p1"]), cles(run("bastion")));
ok("mot libre « casque » : trouvé dans le nom (h1, h2)", idem(cles(run("casque")), ["h1", "h2"]), cles(run("casque")));
ok("deux mots libres : TOUS présents, dans n'importe quel ordre", idem(cles(run("casque bastion")), ["h1", "h2"]) && idem(cles(run("bastion casque")), ["h1", "h2"]), cles(run("casque bastion")));
ok("+mot obligatoire et -mot exclu : « +bastion -exotique » → h1, h2, g1", idem(cles(run("+bastion -exotique")), ["h1", "h2", "g1"]), cles(run("+bastion -exotique")));
ok('"phrase exacte" : « "gants de bastion" » → g1', idem(cles(run('"gants de bastion"')), ["g1"]), cles(run('"gants de bastion"')));

// --- critère effet: (seule clé permise) ---
ok("effet:énergie : valeur normalisée contenue dans effetsDe (h1, h2, p1)", idem(cles(run("effet:énergie")), ["h1", "h2", "p1"]), cles(run("effet:énergie")));
ok("effet:zone → p1 (dégâts de zone)", idem(cles(run("effet:zone")), ["p1"]), cles(run("effet:zone")));
ok("effet: posée, effetsDe null (g1) → l'armure ne passe pas", !cles(run("effet:énergie")).includes("g1"), cles(run("effet:énergie")));
ok("deux effet: = ET (et non OU) : « effet:énergie effet:puissance » → h1, h2 seuls (p1 n'a que « énergie »)", idem(cles(run("effet:énergie effet:puissance")), ["h1", "h2"]), cles(run("effet:énergie effet:puissance")));
ok("effet:absent : aucune correspondance", idem(cles(run("effet:absent")), []), cles(run("effet:absent")));
ok("effet: exclu : « -effet:énergie » retire h1, h2 et p1 (le défaut « collections » écarte déjà j1)", idem(cles(run("-effet:énergie")), ["g1"]), cles(run("-effet:énergie")));
ok("une clé non permise reste du texte libre : « perk:frénésie » cherche le mot « perk:frénésie »… non trouvé → []", idem(cles(run("perk:frenesie")), []), cles(run("perk:frenesie")));

// --- réglages ---
ok("classe titan → h1, h2, g1", idem(cles(run("", { classe: "titan", definitions: "toutes" })), ["h1", "h2", "g1"]), cles(run("", { classe: "titan", definitions: "toutes" })));
ok("slot casque → h1, h2", idem(cles(run("", { slot: "casque", definitions: "toutes" })), ["h1", "h2"]), cles(run("", { slot: "casque", definitions: "toutes" })));
ok("rarete Exotique → p1, j1", idem(cles(run("", { rarete: "Exotique", definitions: "toutes" })), ["j1", "p1"]), cles(run("", { rarete: "Exotique", definitions: "toutes" })));
ok("ensemble Bastion → h1, h2, p1, g1", idem(cles(run("", { ensemble: "Bastion", definitions: "toutes" })), ["h1", "h2", "g1", "p1"]), cles(run("", { ensemble: "Bastion", definitions: "toutes" })));
ok("simulation « simulees » → h1 seul (h2 non simulée ; g1 sans le champ écartée)", idem(cles(run("", { simulation: "simulees", definitions: "toutes" })), ["h1"]), cles(run("", { simulation: "simulees", definitions: "toutes" })));
ok("doublons « doublons » : hash 5301 présent 2 fois dans la LISTE COMPLÈTE → h1, h2", idem(cles(run("", { doublons: "doublons" })), ["h1", "h2"]), cles(run("", { doublons: "doublons" })));
ok("lieu coffre → h2 seul", idem(cles(run("", { lieu: "coffre", definitions: "toutes" })), ["h2"]), cles(run("", { lieu: "coffre", definitions: "toutes" })));
ok("obtention « obtenues » → h1, h2 (obtenu) ; « jamais » → p1", idem(cles(run("", { obtention: "obtenues" })), ["h1", "h2"]) && idem(cles(run("", { obtention: "jamais" })), ["p1"]), [cles(run("", { obtention: "obtenues" })), cles(run("", { obtention: "jamais" }))]);
ok("definitions « toutes » → les 5 ; « hors » → j1 seul ; défaut « collections » → j1 écartée", idem(cles(run("", { definitions: "toutes" })), ["h1", "h2", "g1", "j1", "p1"]) && idem(cles(run("", { definitions: "hors" })), ["j1"]) && !cles(run("")).includes("j1"), [cles(run("", { definitions: "toutes" })), cles(run("", { definitions: "hors" })), cles(run(""))]);

// --- champs absents jamais écartés par un réglage à sa valeur par défaut ---
ok("champs absents (lieu, simulee, obtention sur g1 ; ensemble sur j1) : jamais écartés avec les réglages par défaut", cles(run("")).includes("g1") && reglage({}).lieu === "tous" && reglage({}).simulation === "toutes", cles(run("")));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
if (res.some((r) => !r)) process.exit(1);
