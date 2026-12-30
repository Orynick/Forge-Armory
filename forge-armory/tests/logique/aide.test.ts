// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-1) - contrôles du contenu statique de l'aide et de ses références internes.
// EN: ADDED - checks for static help content and its internal references.
import { FICHES_FA, LEXIQUE, MESURES_PILIERS, PHRASE_PONDERATION, PHRASE_SCORE, RUBRIQUES, SYNONYMES } from "../../src/data/aide";
import { LIBELLES_PILIER } from "../../src/data/piliers";
import { normaliserAide } from "../../src/lib/aide/rechercheAide";
import { CATALOGUE_FA } from "../../src/lib/codesDefaut";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

ok("exactement 6 rubriques", RUBRIQUES.length === 6, RUBRIQUES.length);
ok("rubriques dans l'ordre de la spec §2.1", RUBRIQUES.map((rubrique) => rubrique.id).join(",") === "presentation,score,lexique,que-faire-si,nouveautes,credits", RUBRIQUES.map((rubrique) => rubrique.id));
ok("ids de rubriques uniques", new Set(RUBRIQUES.map((rubrique) => rubrique.id)).size === RUBRIQUES.length);
ok("gabarit {version} conservé dans les nouveautés", RUBRIQUES.find((rubrique) => rubrique.id === "nouveautes")?.resume === "Ce qui a changé en {version}");

ok("exactement 18 entrées de lexique", LEXIQUE.length === 18, LEXIQUE.length);
ok("ids du lexique uniques", new Set(LEXIQUE.map((entree) => entree.id)).size === LEXIQUE.length);
ok("ids du lexique en kebab-case", LEXIQUE.every((entree) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entree.id)), LEXIQUE.map((entree) => entree.id).filter((id) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)));
const idsLexique = new Set(LEXIQUE.map((entree) => entree.id));
ok("chaque voirAussi pointe vers une entrée existante", LEXIQUE.every((entree) => (entree.voirAussi ?? []).every((id) => idsLexique.has(id))), LEXIQUE.flatMap((entree) => (entree.voirAussi ?? []).filter((id) => !idsLexique.has(id))));

ok("le catalogue source contient 34 codes", CATALOGUE_FA.length === 34, CATALOGUE_FA.length);
ok("exactement 34 fiches FA", FICHES_FA.length === 34, FICHES_FA.length);
ok("codes des fiches uniques", new Set(FICHES_FA.map((fiche) => fiche.code)).size === FICHES_FA.length);
ok("exactement une fiche par code du catalogue", CATALOGUE_FA.every((entree) => FICHES_FA.filter((fiche) => fiche.code === entree.code).length === 1), CATALOGUE_FA.map((entree) => entree.code).filter((code) => FICHES_FA.filter((fiche) => fiche.code === code).length !== 1));
ok("aucun code de fiche en trop", FICHES_FA.every((fiche) => CATALOGUE_FA.some((entree) => entree.code === fiche.code)), FICHES_FA.map((fiche) => fiche.code).filter((code) => !CATALOGUE_FA.some((entree) => entree.code === code)));

ok("chaque synonyme vise une entrée du lexique", Object.values(SYNONYMES).every((id) => idsLexique.has(id)), Object.entries(SYNONYMES).filter(([, id]) => !idsLexique.has(id)));
ok("chaque clé de synonyme est déjà normalisée", Object.keys(SYNONYMES).every((cle) => normaliserAide(cle) === cle), Object.keys(SYNONYMES).filter((cle) => normaliserAide(cle) !== cle));
ok("les 11 synonymes de la spec sont présents", Object.keys(SYNONYMES).length === 11 && Object.entries(SYNONYMES).every(([cle, id]) => ({
  surtension: "surcharge-arme",
  "orbe de pouvoir": "orbe-puissance",
  fabriquee: "faconnee",
  craft: "faconnee",
  forgee: "faconnee",
  masterwork: "piece-maitresse",
  palier: "statistiques",
  tier: "perk-ameliore",
  manifest: "donnees-jeu",
  loadout: "load-out",
  simule: "simule",
} as Record<string, string>)[cle] === id), SYNONYMES);

const textes = [
  ...RUBRIQUES.flatMap((rubrique) => [rubrique.id, rubrique.titre, rubrique.resume]),
  ...LEXIQUE.flatMap((entree) => [entree.id, entree.terme, entree.definition, ...(entree.voirAussi ?? [])]),
  ...FICHES_FA.flatMap((fiche) => [fiche.code, fiche.pourquoi, fiche.queFaire]),
  ...Object.values(MESURES_PILIERS),
  PHRASE_SCORE,
  PHRASE_PONDERATION,
  ...Object.entries(SYNONYMES).flat(),
];
ok("aucun texte vide", textes.every((texte) => texte.trim().length > 0), textes.filter((texte) => texte.trim().length === 0));
const tutoiement = /(?:^|[^a-z])(?:tu|ton|ta|tes|toi)(?:$|[^a-z])/;
ok("aucun tutoiement dans les textes", textes.every((texte) => !tutoiement.test(normaliserAide(texte))), textes.filter((texte) => tutoiement.test(normaliserAide(texte))));

ok("MESURES_PILIERS a exactement les 5 clés de LIBELLES_PILIER", Object.keys(MESURES_PILIERS).length === 5 && JSON.stringify(Object.keys(MESURES_PILIERS).sort()) === JSON.stringify(Object.keys(LIBELLES_PILIER).sort()), { mesures: Object.keys(MESURES_PILIERS), libelles: Object.keys(LIBELLES_PILIER) });

if (!res.every(Boolean)) process.exit(1);
console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
