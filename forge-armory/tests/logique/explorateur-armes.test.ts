// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-4a) - tests du module pur de l'explorateur des armes (filtrage commun Inventaire / Collection). / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-4a) - tests of the pure weapon-explorer module (shared Inventory / Collection filtering).
import {
  CLES_ARMES,
  filtrerArmesExplorateur,
  REGLAGES_ARMES_PAR_DEFAUT,
  type ArmeExplorable,
  type ContexteArmes,
  type ReglagesArmes,
} from "../../src/lib/forge/explorateurArmes";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 900)); };
const idem = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const cles = (liste: readonly ArmeExplorable[]) => liste.map((a) => a.cle);
const reglage = (partiel: Partial<ReglagesArmes>): ReglagesArmes => ({ ...REGLAGES_ARMES_PAR_DEFAUT, ...partiel });

const ARMES: ArmeExplorable[] = [
  { cle: "a1", hash: 111, nom: "Arme A", type: "Fusil automatique", slot: "cinetique", rarete: "Légendaire", element: "solaire", archetype: "Adaptatif", lieu: "titan", faconnee: false, simulee: true },
  { cle: "a2", hash: 111, nom: "Arme A", type: "Fusil automatique", slot: "cinetique", rarete: "Légendaire", element: "solaire", archetype: "Adaptatif", lieu: "coffre" },
  { cle: "b1", hash: 222, nom: "Arme B exotique", type: "Fusil à impulsion", slot: "energie", rarete: "Exotique", element: "arc", archetype: "Agile", lieu: "chasseur", faconnee: true },
  { cle: "c1", hash: 333, nom: "Lance-roquettes C", type: "Lance-roquettes", slot: "lourde", rarete: "Légendaire", element: "stase", archetype: "Précision", lieu: "coffre" },
  { cle: "d1", hash: 444, nom: "Mitrailleuse D", type: "Mitrailleuse", slot: "lourde", rarete: "Rare", element: null, lieu: "courrier" },
];

const PERKS: Record<string, ReadonlySet<string> | null> = {
  a1: new Set(["frenesie", "recharge"]),
  a2: new Set(["frenesie"]),
  b1: null,   // perks inconnues (index en préparation)
  c1: new Set(["demolition"]),
  d1: new Set([]),
};

const ctx: ContexteArmes = {
  perksDe: (a) => PERKS[a.cle] ?? new Set<string>(),
  correspondPerks: (a, clesRequises) => {
    if (a.cle === "d1") return null;   // index pas prêt : l'arme ne passe pas
    const p = PERKS[a.cle];
    if (!p) return null;
    return clesRequises.every((c) => p.has(c));
  },
  effetsDe: (a) => (a.cle === "b1" ? null : a.cle === "c1" ? `effets de ${a.nom} : orbe`   // ⚠️ CHANGÉ (26/12/2026, C2-5a relecture) : « orbe » SANS « puissance », pour prouver le ET.
    : `effets de ${a.nom} : orbe de puissance, dégâts de zone`),
  sourceCorrespond: (a, valeur) => (a.hash === 111 || a.hash === 444) && valeur === "raid",
  antiChampionDe: (a) => (a.hash === 222 ? "implacable" : a.hash === 333 ? "surcharge" : undefined),
};

const run = (texte: string, r: Partial<ReglagesArmes> = {}, c: ContexteArmes = ctx) => filtrerArmesExplorateur(ARMES, texte, reglage(r), c);

// --- base : tout, tri par nom ---
ok("texte vide + réglages par défaut : toutes les armes, triées par nom (fr)", idem(cles(run("")), ["a1", "a2", "b1", "c1", "d1"]), cles(run("")));
ok("CLES_ARMES = perk, element, type, source, effet", idem([...CLES_ARMES], ["perk", "element", "type", "source", "effet"]), CLES_ARMES);
// FR : ⚠️ CHANGÉ (25/12/2026, C2-4b) - les deux réglages Collection s'ajoutent aux défauts (décision : défaut « toutes » / « collections »). / EN: ⚠️ CHANGED - the two Collection settings join the defaults.
ok("réglages par défaut neutres", idem(REGLAGES_ARMES_PAR_DEFAUT, { slot: "tous", rarete: "toutes", antiChampion: "tous", archetype: "tous", faconnee: "toutes", simulation: "toutes", doublons: "tous", lieu: "tous", perks: "tirees", colonnesDifferentes: true, obtention: "toutes", definitions: "collections" }), REGLAGES_ARMES_PAR_DEFAUT);

// --- mots libres : règle « tous les mots », nom + type + archétype + perks ---
ok("mot libre « fusil » : nom OU type (a1, a2, b1)", idem(cles(run("fusil")), ["a1", "a2", "b1"]), cles(run("fusil")));
ok("deux mots libres : TOUS présents, dans n'importe quel ordre (a1, a2 seulement)", idem(cles(run("fusil automatique")), ["a1", "a2"]) && idem(cles(run("automatique fusil")), ["a1", "a2"]), cles(run("fusil automatique")));
ok("mot trouvé dans un NOM DE PERK (b) : « frenesie » trouve a1 et a2 via leurs perks", idem(cles(run("frenesie")), ["a1", "a2"]), cles(run("frenesie")));
ok("perks inconnues (null) : le mot n'est cherché que dans nom, type, archétype", idem(cles(run("demolition")), ["c1"]) && !cles(run("frenesie")).includes("b1"), cles(run("demolition")));
ok("mot trouvé dans l'archétype : « agile » → b1", idem(cles(run("agile")), ["b1"]), cles(run("agile")));
ok("+mot obligatoire et -mot exclu : « +fusil -impulsion » → a1, a2", idem(cles(run("+fusil -impulsion")), ["a1", "a2"]), cles(run("+fusil -impulsion")));
ok('"phrase exacte" : « "lance-roquettes" » → c1', idem(cles(run('"lance-roquettes"')), ["c1"]), cles(run('"lance-roquettes"')));

// --- critère perk: ---
ok("perk:Frénésie : toutes les perks exigées, valeur normalisée ; index pas prêt (null) → l'arme ne passe pas", idem(cles(run("perk:Frénésie")), ["a1", "a2"]), cles(run("perk:Frénésie")));
ok("deux perk: (ET) : « perk:frenesie perk:recharge » → a1 seul", idem(cles(run("perk:frenesie perk:recharge")), ["a1"]), cles(run("perk:frenesie perk:recharge")));

// --- critères élément / type / source : OU dans la clé, ET entre clés ---
ok("élément:Solaire → a1, a2 (clé ou nom français, normalisés)", idem(cles(run("élément:Solaire")), ["a1", "a2"]) && idem(cles(run("element:solaire")), ["a1", "a2"]), cles(run("élément:Solaire")));
ok("élément:Cryo-électrique et élément:Arc → b1 (arc)", idem(cles(run("élément:Cryo-électrique")), ["b1"]) && idem(cles(run("élément:Arc")), ["b1"]), [cles(run("élément:Cryo-électrique")), cles(run("élément:Arc"))]);
ok("élément:xyz (valeur inconnue) : aucun résultat, sans erreur", idem(cles(run("élément:xyz")), []), cles(run("élément:xyz")));
ok("deux valeurs de la même clé = OU : « élément:Solaire élément:Arc » → a1, a2, b1", idem(cles(run("élément:Solaire élément:Arc")), ["a1", "a2", "b1"]), cles(run("élément:Solaire élément:Arc")));
ok("clés différentes = ET : « élément:Solaire type:\"Fusil automatique\" » → a1, a2", idem(cles(run('élément:Solaire type:"Fusil automatique"')), ["a1", "a2"]), cles(run('élément:Solaire type:"Fusil automatique"')));
ok("type: comparé sans espaces ni tirets : « type:fusilautomatique » → a1, a2", idem(cles(run("type:fusilautomatique")), ["a1", "a2"]), cles(run("type:fusilautomatique")));
ok("source:raid (valeur du menu) → a1, a2, d1", idem(cles(run("source:raid")), ["a1", "a2", "d1"]), cles(run("source:raid")));
ok("source:Raid (libellé normalisé) → idem", idem(cles(run("source:Raid")), ["a1", "a2", "d1"]), cles(run("source:Raid")));
ok("critère exclu : « -élément:Stase » retire c1, garde le reste", idem(cles(run("-élément:Stase")), ["a1", "a2", "b1", "d1"]), cles(run("-élément:Stase")));

// --- critère effet: ---
ok("effet:orbe : valeur normalisée contenue dans effetsDe ; effetsDe null → l'arme ne passe pas (b1 exclue)", idem(cles(run("effet:orbe")), ["a1", "a2", "c1", "d1"]), cles(run("effet:orbe")));
ok("effet:absent : aucune correspondance", idem(cles(run("effet:absent")), []), cles(run("effet:absent")));
ok("deux effet: = ET (et non OU) : « effet:orbe effet:puissance » → a1, a2, d1 (c1 n'a que « orbe »)", idem(cles(run("effet:orbe effet:puissance")), ["a1", "a2", "d1"]), cles(run("effet:orbe effet:puissance")));

// --- réglages ---
ok("réglage slot : energie → b1", idem(cles(run("", { slot: "energie" })), ["b1"]), cles(run("", { slot: "energie" })));
ok("réglage rareté : Exotique → b1", idem(cles(run("", { rarete: "Exotique" })), ["b1"]), cles(run("", { rarete: "Exotique" })));
ok("réglage anti-champion : implacable → b1 ; surcharge → c1", idem(cles(run("", { antiChampion: "implacable" })), ["b1"]) && idem(cles(run("", { antiChampion: "surcharge" })), ["c1"]), [cles(run("", { antiChampion: "implacable" })), cles(run("", { antiChampion: "surcharge" }))]);
ok("réglage archétype : Adaptatif → a1, a2", idem(cles(run("", { archetype: "Adaptatif" })), ["a1", "a2"]), cles(run("", { archetype: "Adaptatif" })));
ok("réglage lieu : coffre → a2, c1", idem(cles(run("", { lieu: "coffre" })), ["a2", "c1"]), cles(run("", { lieu: "coffre" })));
ok("réglage faconnée : « faconnees » → b1 ; « non-faconnees » → les autres", idem(cles(run("", { faconnee: "faconnees" })), ["b1"]) && idem(cles(run("", { faconnee: "non-faconnees" })), ["a1", "a2", "c1", "d1"]), cles(run("", { faconnee: "faconnees" })));
ok("réglage simulation : « simulees » → a1", idem(cles(run("", { simulation: "simulees" })), ["a1"]), cles(run("", { simulation: "simulees" })));
ok("réglage doublons : hash 111 présent 2 fois dans la liste COMPLÈTE → a1, a2 seuls", idem(cles(run("", { doublons: "doublons" })), ["a1", "a2"]), cles(run("", { doublons: "doublons" })));
ok("doublons calculé avant tout filtre : « fusil » + doublons → a1, a2 quand même", idem(cles(run("fusil", { doublons: "doublons" })), ["a1", "a2"]), cles(run("fusil", { doublons: "doublons" })));

// --- combinaison texte + réglages ---
ok("texte + réglage se cumulent (ET) : « fusil » + slot cinetique → a1, a2", idem(cles(run("fusil", { slot: "cinetique" })), ["a1", "a2"]), cles(run("fusil", { slot: "cinetique" })));
ok("texte + réglage : « fusil » + lieu chasseur → b1", idem(cles(run("fusil", { lieu: "chasseur" })), ["b1"]), cles(run("fusil", { lieu: "chasseur" })));

// ---------- C2-4b : Collection (nomAnglais, obtention, definitions) ----------
// FR : ⚠️ AJOUT (25/12/2026, C2-4b) - les champs Collection : nom anglais, état d'obtention, « dans les Collections du jeu ». / EN: ⚠️ ADDED - Collection fields: English name, obtained state, "in game Collections".
const ARMES_COL: ArmeExplorable[] = [
  { cle: "c1", hash: 5101, nom: "Fusil à pompe solaire référence", nomAnglais: "Reference solar shotgun", type: "Fusil à pompe", slot: "energie", rarete: "Légendaire", element: "solaire", archetype: "Adaptatif", obtention: "obtenu", dansCollections: true },
  { cle: "c2", hash: 5102, nom: "Fusil jumeau de référence", nomAnglais: "Reference twin gun", type: "Fusil à pompe", slot: "cinetique", rarete: "Légendaire", element: "cinetique", archetype: "Agile", obtention: "jamais", dansCollections: true },
  { cle: "c3", hash: 5105, nom: "Arc hors collection référence", nomAnglais: "Reference out-of-collections bow", type: "Arc", slot: "cinetique", rarete: "Légendaire", element: "arc", archetype: "Précision", obtention: "inconnu", dansCollections: false },
  { cle: "c4", hash: 5001, nom: "Fusil d'essai", type: "Fusil automatique", slot: "cinetique", rarete: "Légendaire", element: "cinetique" },   // arme d'Inventaire : champs Collection absents
];
const runCol = (texte: string, r: Partial<ReglagesArmes> = {}) => filtrerArmesExplorateur(ARMES_COL, texte, reglage(r), ctx);
const clesCol = (liste: readonly ArmeExplorable[]) => liste.map((a) => a.cle);
ok("C2-4b nomAnglais : un mot anglais trouve l'arme (« devour » ne trouve rien ; « solar shotgun » → c1)", idem(clesCol(runCol("devour")), []) && idem(clesCol(runCol("solar shotgun")), ["c1"]), [clesCol(runCol("devour")), clesCol(runCol("solar shotgun"))]);
ok("C2-4b nomAnglais : le mot libre cherche AUSSI le nom français (« jumeau » → c2)", idem(clesCol(runCol("jumeau")), ["c2"]), clesCol(runCol("jumeau")));
ok("C2-4b definitions=collections (défaut) : écarte dansCollections === false (c3) ; =hors : écarte dansCollections === true (garde c4, sans champ) ; =toutes : garde tout", idem(clesCol(runCol("")), ["c1", "c4", "c2"]) && idem(clesCol(runCol("", { definitions: "hors" })), ["c3", "c4"]) && idem(clesCol(runCol("", { definitions: "toutes" })), ["c3", "c1", "c4", "c2"]), [clesCol(runCol("")), clesCol(runCol("", { definitions: "hors" })), clesCol(runCol("", { definitions: "toutes" }))]);
ok("C2-4b definitions : une arme SANS le champ (c4, Inventaire) n'est jamais écartée", clesCol(runCol("", { definitions: "collections" })).includes("c4") && clesCol(runCol("", { definitions: "hors" })).includes("c4") && clesCol(runCol("", { definitions: "toutes" })).includes("c4"), clesCol(runCol("", { definitions: "hors" })));
// FR : definitions=collections par défaut : c3 (hors Collections) reste écartée même à obtention « toutes ». / EN: definitions defaults to "collections": c3 stays out even with obtention "toutes".
ok("C2-4b obtention=obtenues : garde obtention === 'obtenu' ; =jamais : garde 'jamais' ; =toutes : garde tout ; une arme SANS le champ est écartée si le réglage n'est pas 'toutes'", idem(clesCol(runCol("", { obtention: "obtenues" })), ["c1"]) && idem(clesCol(runCol("", { obtention: "jamais" })), ["c2"]) && idem(clesCol(runCol("", { obtention: "toutes" })), ["c1", "c4", "c2"]) && !clesCol(runCol("", { obtention: "obtenues" })).includes("c4") && !clesCol(runCol("", { obtention: "jamais" })).includes("c4"), [clesCol(runCol("", { obtention: "obtenues" })), clesCol(runCol("", { obtention: "jamais" }))]);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
