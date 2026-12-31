// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-1) - contrôles de normalisation, priorité, ordre et limites de la recherche de l'aide.
// EN: ADDED - checks for help-search normalization, priorities, ordering and limits.
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-2) - synonyme.tape doit préserver le mot déclencheur d'origine, pas toute la requête.
// EN: CHANGED - synonyme.tape must preserve the original triggering word, not the whole query.
import { FICHES_FA, LEXIQUE, MESURES_PILIERS, PHRASE_PONDERATION, PHRASE_SCORE } from "../../src/data/aide";
import { LIBELLES_PILIER } from "../../src/data/piliers";
import { TEXTE_EXPLICATION_SCORE } from "../../src/components/PanneauResultat";
import { chercherDansAide, normaliserAide } from "../../src/lib/aide/rechercheAide";
import type { ResultatAide } from "../../src/lib/aide/rechercheAide";
import { CATALOGUE_FA } from "../../src/lib/codesDefaut";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

const cleResultat = (resultat: ResultatAide): string => resultat.type === "lexique" ? `lexique:${resultat.id}` : resultat.type === "fiche" ? `fiche:${resultat.code}` : "score";
const texteResultat = (resultat: ResultatAide): string => {
  if (resultat.type === "lexique") {
    const entree = LEXIQUE.find((candidate) => candidate.id === resultat.id);
    return `${entree?.terme ?? ""} ${entree?.definition ?? ""}`;
  }
  if (resultat.type === "fiche") {
    const fiche = FICHES_FA.find((candidate) => candidate.code === resultat.code);
    const message = CATALOGUE_FA.find((entree) => entree.code === resultat.code)?.message ?? "";
    return `${message} ${fiche?.pourquoi ?? ""} ${fiche?.queFaire ?? ""}`;
  }
  return [TEXTE_EXPLICATION_SCORE, PHRASE_SCORE, PHRASE_PONDERATION, ...Object.values(LIBELLES_PILIER), ...Object.values(MESURES_PILIERS)].join(" ");
};

ok("normalisation : minuscules, accents, apostrophe et espaces", normaliserAide("  Façonnée’S  ") === "faconnee's", normaliserAide("  Façonnée’S  "));

const uneLettre = chercherDansAide("f");
ok("une requête d'un caractère ne renvoie rien", uneLettre.resultats.length === 0 && uneLettre.synonyme === undefined, uneLettre);

const codeMajuscules = chercherDansAide("FA-CNX-02");
ok("FA-CNX-02 en majuscules place sa fiche en premier", codeMajuscules.resultats[0]?.type === "fiche" && codeMajuscules.resultats[0].code === "FA-CNX-02", codeMajuscules);
const codeMinuscules = chercherDansAide("fa-cnx-02");
ok("fa-cnx-02 en minuscules place sa fiche en premier", codeMinuscules.resultats[0]?.type === "fiche" && codeMinuscules.resultats[0].code === "FA-CNX-02", codeMinuscules);

const codeInconnu = chercherDansAide("FA-ZZZ-99");
ok("un code FA inconnu ne plante pas et ne place pas de fiche en premier", codeInconnu.resultats[0]?.type !== "fiche", codeInconnu);

const fabriquee = chercherDansAide("fabriquée");
ok("fabriquée place Façonnée en premier", fabriquee.resultats[0]?.type === "lexique" && fabriquee.resultats[0].id === "faconnee" && fabriquee.resultats[0].titre === "Façonnée" && fabriquee.resultats[0].origine === "Lexique", fabriquee);
ok("fabriquée renseigne le synonyme exact", fabriquee.synonyme?.tape === "fabriquée" && fabriquee.synonyme.terme === "Façonnée", fabriquee.synonyme);

const surtension = chercherDansAide("surtension");
ok("surtension place Surcharge d'arme en premier", surtension.resultats[0]?.type === "lexique" && surtension.resultats[0].id === "surcharge-arme" && surtension.resultats[0].titre === "Surcharge d'arme", surtension);

const synonymeDansPhrase = chercherDansAide("  je cherche craft  ");
ok("un mot de la requête peut être un synonyme et tape est rogné", synonymeDansPhrase.resultats[0]?.type === "lexique" && synonymeDansPhrase.resultats[0].id === "faconnee" && synonymeDansPhrase.synonyme?.tape === "craft" && synonymeDansPhrase.synonyme.terme === "Façonnée", synonymeDansPhrase);

const fabriqueeMajuscule = chercherDansAide("Fabriquée");
ok("Fabriquée conserve la forme d'origine du mot déclencheur", fabriqueeMajuscule.synonyme?.tape === "Fabriquée" && fabriqueeMajuscule.synonyme.terme === "Façonnée", fabriqueeMajuscule.synonyme);

const synonymeMultiMots = chercherDansAide("  Orbe de pouvoir  ");
ok("une clé de plusieurs mots conserve la requête entière rognée", synonymeMultiMots.synonyme?.tape === "Orbe de pouvoir" && synonymeMultiMots.synonyme.terme === "Orbe de puissance", synonymeMultiMots.synonyme);

const deuxMots = "build artefact";
const motsDeuxMots = normaliserAide(deuxMots).split(" ");
const resultatsDeuxMots = chercherDansAide(deuxMots).resultats;
ok("tous les mots de la requête sont requis dans chaque résultat", resultatsDeuxMots.length >= 2 && resultatsDeuxMots.every((resultat) => {
  const texte = normaliserAide(texteResultat(resultat));
  return motsDeuxMots.every((mot) => texte.includes(mot));
}), resultatsDeuxMots);

const resultatsBuild = chercherDansAide("build").resultats;
const indexLexique = resultatsBuild.findIndex((resultat) => resultat.type === "lexique");
const indexFiche = resultatsBuild.findIndex((resultat) => resultat.type === "fiche");
const indexScore = resultatsBuild.findIndex((resultat) => resultat.type === "score");
ok("ordre des résultats : lexique, fiches, puis score", indexLexique >= 0 && indexLexique < indexFiche && indexFiche < indexScore, resultatsBuild.map(cleResultat));

const resultatsLarges = chercherDansAide("es").resultats;
ok("aucun doublon dans les résultats", new Set(resultatsLarges.map(cleResultat)).size === resultatsLarges.length, resultatsLarges.map(cleResultat));
ok("une requête large est limitée à 20 résultats", resultatsLarges.length === 20, resultatsLarges.length);

const coherence = chercherDansAide("cohérence théorique");
const resultatScore = coherence.resultats.find((resultat) => resultat.type === "score");
ok("cohérence théorique contient le résultat score avec ses titres exacts", resultatScore?.type === "score" && resultatScore.titre === "Comprendre le score" && resultatScore.origine === "Comprendre le score", coherence);

ok("les phrases et mesures du score sont indexées", ["moyenne pondérée des cinq piliers", "remplace ces poids", "validité complétude"].every((requete) => chercherDansAide(requete).resultats.some((resultat) => resultat.type === "score")), ["moyenne pondérée des cinq piliers", "remplace ces poids", "validité complétude"].map((requete) => ({ requete, resultats: chercherDansAide(requete) })));

const titresFiches = CATALOGUE_FA.map((entree) => {
  const premier = chercherDansAide(entree.code).resultats[0];
  const titreAttendu = entree.message.replace(/\{(?:N|M|compte|raison)\}/g, "…");
  return premier?.type === "fiche" && premier.code === entree.code && premier.titre === titreAttendu && premier.origine === "Que faire si…";
});
ok("les 34 titres de fiches remplacent tous les paramètres par …", titresFiches.every(Boolean), CATALOGUE_FA.map((entree, index) => ({ code: entree.code, valide: titresFiches[index] })).filter((entree) => !entree.valide));

if (!res.every(Boolean)) process.exit(1);
console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
