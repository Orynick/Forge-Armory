// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-1) - tests du module pur de recherche commun : déplacement sans régression, critères, règles de mots et étiquettes. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-1) - tests of the shared pure search module: unchanged move, criteria, word rules and tags.
import {
  analyserRequete,
  correspondRecherche,
  correspondTexte,
  etiquettesDe,
  parserRecherche,
  retirerEtiquette,
  type CleCritere,
} from "../../src/lib/recherche/requete";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 900)); };
const idem = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const CLES: readonly CleCritere[] = ["perk", "element", "type", "source", "effet", "rubrique"];
const VIDES = { termes: [], exactes: [], obligatoires: [], exclus: [] };

const critere = (texte: string, cle: CleCritere, valeur: string, exclu = false) => {
  const r = analyserRequete(texte, CLES);
  ok(`critère ${texte}`, idem(r.criteres, [{ cle, valeur, exclu }]) && idem(
    { termes: r.termes, exactes: r.exactes, obligatoires: r.obligatoires, exclus: r.exclus },
    VIDES,
  ), r);
};

critere("perk:Frénésie", "perk", "Frénésie");
critere("perk: Frénésie", "perk", "Frénésie");
critere('perk:"Main de maître"', "perk", "Main de maître");
critere('perk: "Main de maître"', "perk", "Main de maître");
critere("perk:« Main de maître »", "perk", "Main de maître");
critere("perk: « Main de maître »", "perk", "Main de maître");
critere("-élément:Stase", "element", "Stase", true);
critere("+type:Arc", "type", "Arc");
critere("Élément:Solaire", "element", "Solaire");
critere("ELEMENT:solaire", "element", "solaire");
critere("element:Solaire", "element", "Solaire");
critere("effet:orbe", "effet", "orbe");
critere("source:raid", "source", "raid");
critere("rubrique:Alliés", "rubrique", "Alliés");

{
  const r = analyserRequete("perk:", CLES);
  ok("critère sans valeur ignoré à la fin", idem(r, { ...VIDES, criteres: [] }), r);
}
{
  const r = analyserRequete("perk:Frénésie", []);
  ok("clé non permise conservée comme texte libre", idem(r, { ...parserRecherche("perk:Frénésie"), criteres: [] }), r);
}
for (const texte of ["10:30", "Note:"]) {
  const r = analyserRequete(texte, CLES);
  ok(`préfixe inconnu ${texte} conservé comme texte libre`, idem(r, { ...parserRecherche(texte), criteres: [] }), r);
}
{
  const r = analyserRequete('libre perk:Frénésie +Saladin -Légendes "Bannière de Fer"', ["perk"]);
  ok("les critères ne rejoignent aucun tableau historique", idem(r, {
    termes: ["libre"],
    exactes: ["Bannière de Fer"],
    obligatoires: ["Saladin"],
    exclus: ["Légendes"],
    criteres: [{ cle: "perk", valeur: "Frénésie", exclu: false }],
  }), r);
}

const textesEquivalence = [
  "",
  "   ",
  "fusil",
  "fusil   pompe",
  "  fusil   pompe  ",
  '"phrase exacte"',
  '"phrase non fermee',
  '+"phrase exacte"',
  '-"phrase exclue"',
  "« phrase française »",
  "« phrase non fermee",
  "+Saladin -Légendes libre",
  "+ Saladin - Légendes",
  "perk:Frénésie",
  "perk: Frénésie",
  'perk:"Main de maître"',
  "-élément:Stase",
  "10:30 Note:",
  "fusil +\"Bannière de Fer\" -Légendes « Alliés »",
  "+\"non fermee",
];
for (const texte of textesEquivalence) {
  const attendu = { ...parserRecherche(texte), criteres: [] };
  const obtenu = analyserRequete(texte, []);
  ok(`analyserRequete(${JSON.stringify(texte)}, []) = parserRecherche + criteres vide`, idem(obtenu, attendu), { obtenu, attendu });
}

const couples: Array<[string, string]> = [
  ["Fusil à pompe", "fusil"],
  ["Fusil à pompe", "fusil pompe"],
  ["Fusil d'éclaireur", "fusil pompe"],
  ["pompe puis fusil", "fusil pompe"],
  ["Bannière de Fer", '"Bannière de Fer"'],
  ["Bannière de Fer", '"bannière de fer"'],
  ["Bannière de Fer", '"Bannière"'],
  ["Saladin et Légendes", "+Saladin"],
  ["Saladin et Légendes", "+saladin +légendes"],
  ["Saladin et Légendes", "-Légendes"],
  ["Saladin seul", "-Légendes"],
  ["Saladin seul", "-saladin"],
  ["Texte exact ici", '+"texte exact"'],
  ["Texte exact ici", '-"texte exact"'],
  ["Texte différent", '-"texte exact"'],
  ["Crème brûlée", "creme brulee"],
  ["Crème brûlée", "CRÈME BRÛLÉE"],
  ["Crème brûlée", "+creme -brulee"],
  ["alpha beta", "alpha gamma"],
  ["beta gamma", "alpha gamma"],
  ["alpha beta", "+alpha beta"],
  ["alpha beta", '"alpha beta" gamma'],
  ["rien à signaler", ""],
  ["rien à signaler", "-absent"],
];
for (const [haystack, texte] of couples) {
  for (const respecterCasse of [false, true]) {
    const requete = parserRecherche(texte);
    const attendu = correspondRecherche(haystack, requete, respecterCasse);
    const obtenu = correspondTexte(haystack, requete, respecterCasse, "un");
    ok(`règle un identique : ${JSON.stringify([haystack, texte, respecterCasse])}`, obtenu === attendu, { obtenu, attendu });
  }
}

{
  const r = (texte: string) => parserRecherche(texte);
  ok("règle tous : fusil pompe trouve Fusil à pompe", correspondTexte("Fusil à pompe", r("fusil pompe"), false, "tous"));
  ok("règle tous : les mots peuvent être dans n'importe quel ordre", correspondTexte("pompe à répétitions du fusil", r("fusil pompe"), false, "tous"));
  ok("règle tous : un mot libre manquant rejette", !correspondTexte("Fusil d'éclaireur", r("fusil pompe"), false, "tous"));
  ok("règle tous : les mots libres restent exigés avec +mot", correspondTexte("Fusil à pompe solaire", r("fusil pompe +solaire"), false, "tous") && !correspondTexte("Fusil à pompe", r("fusil pompe +solaire"), false, "tous"));
  ok("règle tous : les mots libres restent exigés avec une phrase exacte", correspondTexte("Fusil à pompe solaire", r('fusil pompe "à pompe"'), false, "tous") && !correspondTexte("Solaire à pompe", r('fusil pompe "à pompe"'), false, "tous"));
  ok("règle tous : accents et majuscules ignorés sans respecterCasse", correspondTexte("FUSIL À POMPE", r("fusil a pompe"), false, "tous"));
  ok("règle tous : respecterCasse conserve la casse", !correspondTexte("FUSIL À POMPE", r("fusil a pompe"), true, "tous") && correspondTexte("FUSIL À POMPE", r("FUSIL A POMPE"), true, "tous"));
  ok("règle tous : exclusions et obligatoires inchangées", !correspondTexte("Fusil à pompe solaire", r("fusil pompe -solaire"), false, "tous") && correspondTexte("Fusil à pompe", r("fusil pompe +fusil"), false, "tous"));
  const avecCritere = analyserRequete("perk:Frénésie", ["perk"]);
  ok("correspondTexte n'évalue pas les critères", correspondTexte("texte sans perk", avecCritere, false, "tous") && correspondTexte("texte sans perk", avecCritere, false, "un"));
}

{
  const texte = 'perk:Frénésie +Saladin -élément:Stase -Légendes "Bannière de Fer" « Autre phrase » type:"Fusil à pompe"';
  const r = analyserRequete(texte, CLES);
  const etiquettes = etiquettesDe(r);
  const attendues = [
    { id: "e0", libelle: "perk : Frénésie", genre: "critere" },
    { id: "e1", libelle: "+Saladin", genre: "obligatoire" },
    { id: "e2", libelle: "-élément : Stase", genre: "critere" },
    { id: "e3", libelle: "-Légendes", genre: "exclu" },
    { id: "e4", libelle: '"Bannière de Fer"', genre: "exacte" },
    { id: "e5", libelle: '"Autre phrase"', genre: "exacte" },
    { id: "e6", libelle: "type : Fusil à pompe", genre: "critere" },
  ];
  ok("etiquettesDe : ordre de saisie et libellés exacts", idem(etiquettes, attendues), etiquettes);
  ok("etiquettesDe : ids stables pour un même texte", idem(etiquettesDe(analyserRequete(texte, CLES)), etiquettes));
}
{
  const r = analyserRequete('libre +Saladin milieu -Légendes "Bannière de Fer" fin', CLES);
  const etiquettes = etiquettesDe(r);
  ok("etiquettesDe : les mots libres n'ont pas d'étiquette", idem(etiquettes.map((e) => e.libelle), ["+Saladin", "-Légendes", '"Bannière de Fer"']) && etiquettesDe(r).length === 3, etiquettes);
}

{
  const texte = 'avant perk: Frénésie +Saladin -Légendes "Bannière de Fer" après';
  const r = analyserRequete(texte, CLES);
  const etiquettes = etiquettesDe(r);
  const rendus = etiquettes.map((e) => retirerEtiquette(texte, e.id, CLES));
  const attendus = [
    'avant +Saladin -Légendes "Bannière de Fer" après',
    'avant perk: Frénésie -Légendes "Bannière de Fer" après',
    'avant perk: Frénésie +Saladin "Bannière de Fer" après',
    'avant perk: Frénésie +Saladin -Légendes après',
  ];
  ok("retirerEtiquette : texte exact pour chaque genre", idem(rendus, attendus), rendus);
  for (let i = 0; i < etiquettes.length; i += 1) {
    const apres = analyserRequete(rendus[i], CLES);
    const restantes = etiquettesDe(apres).map((e) => ({ libelle: e.libelle, genre: e.genre }));
    const attendues = etiquettes.filter((_, j) => j !== i).map((e) => ({ libelle: e.libelle, genre: e.genre }));
    ok(`retirerEtiquette : une étiquette de moins, rien d'autre ne change (${etiquettes[i].genre})`, idem(restantes, attendues) && idem(apres.termes, r.termes), { restantes, attendues, apres });
  }
}
{
  const texte = 'garde  perk:"Main de maître"   +Saladin';
  const r = analyserRequete(texte, CLES);
  const id = etiquettesDe(r)[0].id;
  ok("retirerEtiquette : critère entre guillemets retiré en entier", retirerEtiquette(texte, id, CLES) === "garde +Saladin", retirerEtiquette(texte, id, CLES));
}
{
  const texte = "garde « Bannière de Fer » +Saladin";
  const r = analyserRequete(texte, CLES);
  const id = etiquettesDe(r)[0].id;
  ok("retirerEtiquette : guillemets français retirés en entier", retirerEtiquette(texte, id, CLES) === "garde +Saladin", retirerEtiquette(texte, id, CLES));
}
{
  const texte = "  garde   +Saladin  ";
  ok("retirerEtiquette : id inconnu inchangé", retirerEtiquette(texte, "inconnu", CLES) === texte);
}

{
  const texte = "perk:x +Saladin";
  ok("relecture PR #143 : avec rubrique seule, e0 retire +Saladin", retirerEtiquette(texte, "e0", ["rubrique"]) === "perk:x", retirerEtiquette(texte, "e0", ["rubrique"]));
  ok("relecture PR #143 : avec perk, e0 retire le critère", retirerEtiquette(texte, "e0", ["perk"]) === "+Saladin", retirerEtiquette(texte, "e0", ["perk"]));
  ok("relecture PR #143 : avec perk, e1 retire +Saladin", retirerEtiquette(texte, "e1", ["perk"]) === "perk:x", retirerEtiquette(texte, "e1", ["perk"]));
}

{
  const textes = [
    "perk:x +Saladin",
    'rubrique:Alliés -Légendes "Bannière de Fer"',
    'libre perk:"Main de maître" +Saladin fin',
    "-élément:Stase type:Arc effet:orbe",
    "avant source:raid « Phrase exacte » -mot après",
  ];
  const listes: Array<readonly CleCritere[]> = [[], ["rubrique"], CLES];
  for (const texte of textes) {
    for (const cles of listes) {
      const avant = etiquettesDe(analyserRequete(texte, cles));
      for (const etiquette of avant) {
        const rendu = retirerEtiquette(texte, etiquette.id, cles);
        const restantes = etiquettesDe(analyserRequete(rendu, cles)).map((e) => ({ libelle: e.libelle, genre: e.genre }));
        const attendues = avant.filter((e) => e.id !== etiquette.id).map((e) => ({ libelle: e.libelle, genre: e.genre }));
        ok(
          `relecture PR #143 : ${JSON.stringify(texte)} avec ${JSON.stringify(cles)} retire exactement ${etiquette.libelle}`,
          idem(restantes, attendues) && !restantes.some((e) => e.libelle === etiquette.libelle && e.genre === etiquette.genre),
          { rendu, restantes, attendues },
        );
      }
    }
  }
}

{
  const original = analyserRequete('+Saladin perk:Frénésie -Légendes "Bannière de Fer"', CLES);
  const copie = { ...original };
  const etiquettesOriginales = etiquettesDe(original);
  const etiquettesCopie = etiquettesDe(copie);
  ok(
    "etiquettesDe : une copie rend les mêmes libellés groupés par genre, avec des ids réassignés",
    idem(etiquettesCopie.map((e) => e.libelle), ["perk : Frénésie", "+Saladin", "-Légendes", '"Bannière de Fer"'])
      && idem(etiquettesCopie.map((e) => e.genre), ["critere", "obligatoire", "exclu", "exacte"])
      && idem(etiquettesCopie.map((e) => e.libelle).sort(), etiquettesOriginales.map((e) => e.libelle).sort())
      && etiquettesOriginales[1].id !== etiquettesCopie[0].id,
    { original: etiquettesOriginales, copie: etiquettesCopie },
  );
}

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
