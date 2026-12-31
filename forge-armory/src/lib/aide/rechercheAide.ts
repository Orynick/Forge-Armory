// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-1) - normalisation et recherche pure dans le contenu de l'aide.
// EN: ADDED - pure normalization and search across help content.
import { FICHES_FA, LEXIQUE, MESURES_PILIERS, PHRASE_PONDERATION, PHRASE_SCORE, SYNONYMES } from "../../data/aide";
import { LIBELLES_PILIER } from "../../data/piliers";
import { TEXTE_EXPLICATION_SCORE } from "../../components/PanneauResultat";
import { CATALOGUE_FA } from "../codesDefaut";
import type { CodeDefaut } from "../codesDefaut";

export function normaliserAide(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export type ResultatAide =
  | { type: "lexique"; id: string; titre: string; origine: string }
  | { type: "fiche"; code: CodeDefaut; titre: string; origine: string }
  | { type: "score"; titre: string; origine: string };

const TEXTES_LEXIQUE = new Map(LEXIQUE.map((entree) => [entree.id, normaliserAide(`${entree.terme} ${entree.definition}`)] as const));
const TEXTES_FICHES = new Map(FICHES_FA.map((fiche) => {
  const message = CATALOGUE_FA.find((entree) => entree.code === fiche.code)?.message ?? "";
  return [fiche.code, normaliserAide(`${message} ${fiche.pourquoi} ${fiche.queFaire}`)] as const;
}));
const TEXTE_SCORE = normaliserAide([
  TEXTE_EXPLICATION_SCORE,
  PHRASE_SCORE,
  PHRASE_PONDERATION,
  ...Object.values(LIBELLES_PILIER),
  ...Object.values(MESURES_PILIERS),
].join(" "));

function contientTousLesMots(texte: string, mots: string[]): boolean {
  return mots.every((mot) => texte.includes(mot));
}

function titreFiche(code: CodeDefaut): string {
  const message = CATALOGUE_FA.find((entree) => entree.code === code)?.message ?? code;
  return message.replace(/\{(?:N|M|compte|raison)\}/g, "…");
}

export function chercherDansAide(requete: string): { resultats: ResultatAide[]; synonyme?: { tape: string; terme: string } } {
  const requeteNormalisee = normaliserAide(requete);
  if (requeteNormalisee.length < 2) return { resultats: [] };

  const mots = requeteNormalisee.split(" ").filter(Boolean);
  const resultats: ResultatAide[] = [];
  const lexiqueVus = new Set<string>();
  const fichesVues = new Set<CodeDefaut>();
  let synonyme: { tape: string; terme: string } | undefined;

  if (/^fa-[a-z]{3}-\d{2}$/.test(requeteNormalisee)) {
    const fiche = FICHES_FA.find((entree) => normaliserAide(entree.code) === requeteNormalisee);
    if (fiche) {
      resultats.push({ type: "fiche", code: fiche.code, titre: titreFiche(fiche.code), origine: "Que faire si…" });
      fichesVues.add(fiche.code);
    }
  }

  // FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-2) - synonyme.tape garde le mot déclencheur dans sa forme d'origine ; une clé de plusieurs mots garde la requête entière rognée.
  // EN: CHANGED - synonyme.tape keeps the triggering word in its original form; a multi-word key keeps the whole trimmed query.
  const motsOriginaux = requete.trim().split(/\s+/).filter(Boolean);
  let cleSynonyme: string | undefined;
  let tapeSynonyme: string | undefined;
  if (Object.prototype.hasOwnProperty.call(SYNONYMES, requeteNormalisee)) {
    cleSynonyme = requeteNormalisee;
    tapeSynonyme = requete.trim();
  } else {
    const indexMot = mots.findIndex((mot) => Object.prototype.hasOwnProperty.call(SYNONYMES, mot));
    if (indexMot >= 0) {
      cleSynonyme = mots[indexMot];
      tapeSynonyme = motsOriginaux[indexMot];
    }
  }
  if (cleSynonyme) {
    const entree = LEXIQUE.find((candidate) => candidate.id === SYNONYMES[cleSynonyme]);
    if (entree) {
      resultats.push({ type: "lexique", id: entree.id, titre: entree.terme, origine: "Lexique" });
      lexiqueVus.add(entree.id);
      synonyme = { tape: tapeSynonyme ?? requete.trim(), terme: entree.terme };
    }
  }

  for (const entree of LEXIQUE) {
    if (lexiqueVus.has(entree.id)) continue;
    if (contientTousLesMots(TEXTES_LEXIQUE.get(entree.id) ?? "", mots)) {
      resultats.push({ type: "lexique", id: entree.id, titre: entree.terme, origine: "Lexique" });
      lexiqueVus.add(entree.id);
    }
  }

  for (const fiche of FICHES_FA) {
    if (fichesVues.has(fiche.code)) continue;
    if (contientTousLesMots(TEXTES_FICHES.get(fiche.code) ?? "", mots)) {
      resultats.push({ type: "fiche", code: fiche.code, titre: titreFiche(fiche.code), origine: "Que faire si…" });
      fichesVues.add(fiche.code);
    }
  }

  if (contientTousLesMots(TEXTE_SCORE, mots)) {
    resultats.push({ type: "score", titre: "Comprendre le score", origine: "Comprendre le score" });
  }

  return {
    resultats: resultats.slice(0, 20),
    ...(synonyme ? { synonyme } : {}),
  };
}
